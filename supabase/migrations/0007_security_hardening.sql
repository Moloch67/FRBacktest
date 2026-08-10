-- FRBacktest: zero-trust security hardening.
--
-- Layers on top of 0001-0006:
--   1. Bounded input sizes (check constraints) so one row can't blow up storage.
--   2. Column-level grants: clients can never update id/user_id/timestamps and
--      can never touch plan/role/plan_expires_at directly -- not even via SQL.
--   3. Race-safe plan-limit counters (row lock on the profile).
--   4. Privileged actions (plan/role changes, account deletion) go through
--      SECURITY DEFINER RPCs that require a real admin and write an audit log.
--   5. Trigger helper functions are no longer executable by clients.
--
-- Safe to run more than once.

-- ---------------------------------------------------------------------------
-- 1. Input bounds
-- ---------------------------------------------------------------------------

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'profiles_display_name_len' and conrelid = 'public.profiles'::regclass) then
    alter table public.profiles
      add constraint profiles_display_name_len
      check (display_name is null or char_length(display_name) <= 60);
  end if;

  if not exists (select 1 from pg_constraint where conname = 'sessions_name_len' and conrelid = 'public.sessions'::regclass) then
    alter table public.sessions
      add constraint sessions_name_len
      check (char_length(name) <= 120);
  end if;

  if not exists (select 1 from pg_constraint where conname = 'sessions_trades_size' and conrelid = 'public.sessions'::regclass) then
    alter table public.sessions
      add constraint sessions_trades_size
      check (jsonb_array_length(trades) <= 500);
  end if;

  if not exists (select 1 from pg_constraint where conname = 'journal_setup_len' and conrelid = 'public.journal_entries'::regclass) then
    alter table public.journal_entries
      add constraint journal_setup_len
      check (setup is null or char_length(setup) <= 120);
  end if;

  if not exists (select 1 from pg_constraint where conname = 'journal_emotion_len' and conrelid = 'public.journal_entries'::regclass) then
    alter table public.journal_entries
      add constraint journal_emotion_len
      check (emotion is null or char_length(emotion) <= 40);
  end if;

  if not exists (select 1 from pg_constraint where conname = 'journal_notes_len' and conrelid = 'public.journal_entries'::regclass) then
    alter table public.journal_entries
      add constraint journal_notes_len
      check (notes is null or char_length(notes) <= 5000);
  end if;

  if not exists (select 1 from pg_constraint where conname = 'journal_tags_len' and conrelid = 'public.journal_entries'::regclass) then
    alter table public.journal_entries
      add constraint journal_tags_len
      check (cardinality(tags) <= 12);
  end if;

  if not exists (select 1 from pg_constraint where conname = 'challenges_name_len' and conrelid = 'public.challenges'::regclass) then
    alter table public.challenges
      add constraint challenges_name_len
      check (char_length(name) <= 120);
  end if;
end $$;

-- Tag item length: a check constraint cannot contain a subquery in PostgreSQL,
-- so this rule is a trigger instead.
create or replace function public.enforce_journal_tag_length()
returns trigger
language plpgsql
set search_path = public
as $$
declare
  t text;
begin
  foreach t in array new.tags loop
    if char_length(t) > 60 then
      raise exception 'Tags are limited to 60 characters'
        using errcode = 'check_violation';
    end if;
  end loop;
  return new;
end;
$$;

drop trigger if exists journal_tag_length on public.journal_entries;
create trigger journal_tag_length
  before insert or update on public.journal_entries
  for each row execute function public.enforce_journal_tag_length();

revoke all on function public.enforce_journal_tag_length() from public;

-- ---------------------------------------------------------------------------
-- 2. Column-level grants (defense in depth under RLS)
-- ---------------------------------------------------------------------------

-- Profiles: plan/role/expiry are only writable through admin_update_profile().
revoke update (id, role, plan, plan_expires_at, created_at, updated_at)
  on public.profiles from authenticated;

-- System columns on user content tables.
revoke update (id, user_id, created_at, updated_at)
  on public.sessions from authenticated;
revoke update (id, user_id, created_at, updated_at)
  on public.journal_entries from authenticated;
-- challenges has no created_at/updated_at columns; outcome columns
-- (status, breach_reason, ...) stay client-writable for the challenge flow.
revoke update (id, user_id)
  on public.challenges from authenticated;

-- ---------------------------------------------------------------------------
-- 3. Race-safe plan limits
-- ---------------------------------------------------------------------------

create or replace function public.enforce_session_limits()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  user_plan  public.plan_tier;
  expires_at timestamptz;
  limit_n    int;
  used_n     int;
begin
  -- Lock the user's profile row: serializes inserts per user so two racing
  -- requests can't both pass the count check (count-based limits).
  select p.plan, p.plan_expires_at
    into user_plan, expires_at
    from public.profiles p
   where p.id = new.user_id
     for update;

  if user_plan is null then
    raise exception 'No profile for user %', new.user_id;
  end if;

  -- An expired paid plan falls back to free until the payment webhook renews it.
  if expires_at is not null and expires_at < now() then
    user_plan := 'free';
  end if;

  -- Market access
  if not exists (
    select 1 from public.plan_markets m
     where m.plan = user_plan
       and (m.symbol = new.symbol or m.symbol = '*')
  ) then
    raise exception
      'Market % is not available on the % plan', new.symbol, user_plan
      using errcode = 'check_violation';
  end if;

  -- Session count
  select l.max_sessions into limit_n
    from public.plan_limits l where l.plan = user_plan;

  if limit_n >= 0 then
    select count(*) into used_n
      from public.sessions s where s.user_id = new.user_id;

    if used_n >= limit_n then
      raise exception
        'The % plan allows % saved sessions', user_plan, limit_n
        using errcode = 'check_violation';
    end if;
  end if;

  return new;
end;
$$;

create or replace function public.enforce_journal_limit()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  user_plan  public.plan_tier;
  expires_at timestamptz;
  limit_n    int;
  used_n     int;
begin
  select p.plan, p.plan_expires_at
    into user_plan, expires_at
    from public.profiles p
   where p.id = new.user_id
     for update;

  if user_plan is null then
    raise exception 'No profile for user %', new.user_id;
  end if;

  if expires_at is not null and expires_at < now() then
    user_plan := 'free';
  end if;

  select l.max_journal_entries into limit_n
    from public.plan_limits l where l.plan = user_plan;

  if limit_n >= 0 then
    select count(*) into used_n
      from public.journal_entries j where j.user_id = new.user_id;

    if used_n >= limit_n then
      raise exception
        'The % plan stores % journal entries', user_plan, limit_n
        using errcode = 'check_violation';
    end if;
  end if;

  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- 4. Privileged actions + audit log
-- ---------------------------------------------------------------------------

-- Audit trail for privileged actions. RLS is enabled and there are NO policies,
-- so no client (not even an admin) can read or write it through PostgREST.
-- It is only written by the SECURITY DEFINER functions below (and readable with
-- the service_role key / in the SQL editor).
create table if not exists public.admin_audit_log (
  id         bigint generated always as identity primary key,
  action     text not null,
  actor_id   uuid not null references auth.users (id) on delete cascade,
  target_id  uuid references auth.users (id) on delete cascade,
  details    jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists admin_audit_actor_idx
  on public.admin_audit_log (actor_id, created_at desc);

alter table public.admin_audit_log enable row level security;

-- Admin changes a user's plan or role. Requires a real admin server-side
-- (is_admin() reads the profiles table as the definer, so a spoofed
-- role/plan column or JWT claim cannot help) and writes an audit row.
create or replace function public.admin_update_profile(
  p_user_id uuid,
  p_plan    public.plan_tier default null,
  p_role    public.user_role default null
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  acting_admin uuid := auth.uid();
  target_plan  public.plan_tier;
  target_role  public.user_role;
  is_last_admin boolean;
begin
  if acting_admin is null then
    raise exception 'Not authenticated';
  end if;

  if not public.is_admin() then
    raise exception 'Only admins can change plans or roles';
  end if;

  if p_user_id is null or (p_plan is null and p_role is null) then
    raise exception 'Nothing to update';
  end if;

  select plan, role into target_plan, target_role
    from public.profiles where id = p_user_id;

  if target_plan is null then
    raise exception 'No profile for user %', p_user_id;
  end if;

  if p_role is not null and p_role <> target_role and p_role <> 'admin' then
    -- Guard: never leave the system without a single admin.
    select count(*) = 1 and count(*) filter (where id = p_user_id) = 1
      into is_last_admin
      from public.profiles where role = 'admin';

    if is_last_admin then
      raise exception 'Cannot demote the last admin';
    end if;
  end if;

  update public.profiles
     set plan = coalesce(p_plan, plan),
         role = coalesce(p_role, role)
   where id = p_user_id;

  insert into public.admin_audit_log (action, actor_id, target_id, details)
  values (
    'admin_update_profile',
    acting_admin,
    p_user_id,
    jsonb_build_object(
      'plan', target_plan,
      'role', target_role,
      'plan_new', p_plan,
      'role_new', p_role
    )
  );
end;
$$;

revoke all on function public.admin_update_profile(uuid, public.plan_tier, public.user_role) from public;
grant execute on function public.admin_update_profile(uuid, public.plan_tier, public.user_role) to authenticated;

-- Account deletion also gets an audit row (actors who delete themselves are
-- gone, so the row is written before the auth.users delete cascades).
create or replace function public.delete_own_account()
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
begin
  if uid is null then
    raise exception 'Not authenticated';
  end if;

  insert into public.admin_audit_log (action, actor_id, target_id, details)
  values ('delete_account', uid, uid, '{}'::jsonb);

  delete from auth.users where id = uid;
end;
$$;

revoke all on function public.delete_own_account() from public;
grant execute on function public.delete_own_account() to authenticated;

-- ---------------------------------------------------------------------------
-- 5. Trigger helpers are not client-callable
-- ---------------------------------------------------------------------------

revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to authenticated;

revoke all on function public.enforce_session_limits() from public;
revoke all on function public.enforce_journal_limit() from public;
revoke all on function public.touch_updated_at() from public;

-- ---------------------------------------------------------------------------
-- Manual verification (run each as the matching role):
--   1. User A can never see/edit User B's rows (policies).
--   2. update profiles set plan='elite' where id = own -> column-level revoked.
--   3. select public.enforce_journal_limit() -> permission denied.
--   4. select admin_update_profile(...) as a normal user -> 'Only admins...'.
--   5. An admin demoting the last admin -> 'Cannot demote the last admin'.
--   6. Free user racing two session saves -> only the allowed count succeeds.
--   7. delete_own_account removes the auth user and cascades every row.
-- ---------------------------------------------------------------------------
