-- ============================================================================
-- FRBacktest — apply_pending.sql  (LIVE-DB auf Repository-Stand bringen)
-- ----------------------------------------------------------------------------
-- Einmal ausführen (SQL Editor, postgres role). Idempotent: Wiederholung
-- gefahrlos. Reihenfolge ist absichtlich:
--
--   A) 0005-REVERT: Test-Entsperrung der Plan-Limits zurücknehmen.
--   B) 0008:        Admin-Console-Backend (site_settings, Audit-Log-RPCs) —
--                   fehlte bisher in der Live-DB (HTTP 404 bestätigt).
--   C) 0009:        Audit-Log überlebt Kontolöschungen (FK SET NULL) +
--                   Challenge-Cap (1000).
--   D) 0010:        Race-Condition-Fixes (last-admin, Challenge-Quota),
--                   profiles.email-Revoke, Audit-Identität aus auth.users,
--                   Site-Settings-Whitelist.
--
-- Bitte danach supabase/verify_security.sql einspielen und die manuellen
-- Checks der Migrationen durchgehen.
-- ============================================================================

-- ---------------------------------------------------------------------------
-- A) REVERT DER TEST-ENTSPERRUNG (Migration 0005)
-- ---------------------------------------------------------------------------

alter table public.profiles alter column plan set default 'free';

update public.plan_limits
   set max_sessions = 3, max_journal_entries = 50
 where plan = 'free';

update public.plan_limits
   set max_sessions = 50, max_journal_entries = -1
 where plan = 'pro';

delete from public.plan_markets
 where symbol = '*' and plan in ('free', 'pro');

-- Hinweis: Dein Konto (muhammad18hd@gmail.com) behält plan='elite' -> Admin
-- hat weiterhin vollen Zugriff. Neu angelegte Accounts starten mit 'free'.

-- ---------------------------------------------------------------------------
-- B) MIGRATION 0008 — ADMIN-CONSOLE-BACKEND
-- ---------------------------------------------------------------------------

create table if not exists public.site_settings (
  key        text primary key,
  value      text not null,
  updated_at timestamptz not null default now()
);

alter table public.site_settings enable row level security;

drop policy if exists site_settings_select_public on public.site_settings;
create policy site_settings_select_public
  on public.site_settings for select
  using (true);

create or replace function public.admin_update_site_settings(
  p_key   text,
  p_value text
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  acting_admin uuid := auth.uid();
begin
  if acting_admin is null then
    raise exception 'Not authenticated';
  end if;

  if not public.is_admin() then
    raise exception 'Only admins can change site settings';
  end if;

  if p_key is null or char_length(p_key) > 60 then
    raise exception 'Invalid setting key';
  end if;
  if char_length(p_value) > 4000 then
    raise exception 'Value too long (max 4000 characters)';
  end if;

  insert into public.site_settings (key, value)
  values (p_key, p_value)
  on conflict (key) do update set value = excluded.value;

  insert into public.admin_audit_log (action, actor_id, details)
  values ('admin_update_site_settings', acting_admin,
          jsonb_build_object('key', p_key, 'value_length', char_length(p_value)));
end;
$$;

revoke all on function public.admin_update_site_settings(text, text) from public;
grant execute on function public.admin_update_site_settings(text, text) to authenticated;

create or replace function public.get_audit_log(p_limit int default 50)
returns table (
  created_at  timestamptz,
  actor_email text,
  action      text,
  details     jsonb
)
language sql
security definer
set search_path = public
as $$
  select a.created_at,
         coalesce(p.email, 'deleted user') as actor_email,
         a.action,
         a.details
    from public.admin_audit_log a
    left join public.profiles p on p.id = a.actor_id
   where public.is_admin()
   order by a.created_at desc
   limit least(greatest(p_limit, 1), 200);
$$;

revoke all on function public.get_audit_log(int) from public;
grant execute on function public.get_audit_log(int) to authenticated;

-- ---------------------------------------------------------------------------
-- C) MIGRATION 0009 — AUDIT-LOG-FORENSIK + CHALLENGE-LIMIT
-- ---------------------------------------------------------------------------

alter table public.admin_audit_log
  alter column actor_id drop not null;

do $$
begin
  if exists (
    select 1 from pg_constraint
    where conname = 'admin_audit_log_actor_id_fkey'
      and conrelid = 'public.admin_audit_log'::regclass
  ) then
    alter table public.admin_audit_log
      drop constraint admin_audit_log_actor_id_fkey;
  end if;

  if exists (
    select 1 from pg_constraint
    where conname = 'admin_audit_log_target_id_fkey'
      and conrelid = 'public.admin_audit_log'::regclass
  ) then
    alter table public.admin_audit_log
      drop constraint admin_audit_log_target_id_fkey;
  end if;
end $$;

alter table public.admin_audit_log
  add constraint admin_audit_log_actor_id_fkey
  foreign key (actor_id) references auth.users (id) on delete set null;

alter table public.admin_audit_log
  add constraint admin_audit_log_target_id_fkey
  foreign key (target_id) references auth.users (id) on delete set null;

create or replace function public.enforce_challenge_limit()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  used_n int;
begin
  select count(*) into used_n
    from public.challenges
   where user_id = new.user_id;

  if used_n >= 1000 then
    raise exception 'The maximum number of challenges per account is 1000'
      using errcode = 'check_violation';
  end if;

  return new;
end;
$$;

drop trigger if exists challenges_enforce_limit on public.challenges;
create trigger challenges_enforce_limit
  before insert on public.challenges
  for each row execute function public.enforce_challenge_limit();

revoke all on function public.enforce_challenge_limit() from public;

-- ---------------------------------------------------------------------------
-- D) MIGRATION 0010 — RACE-SAFETY + IDENTITY
-- ---------------------------------------------------------------------------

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
  acting_admin  uuid := auth.uid();
  target_plan   public.plan_tier;
  target_role   public.user_role;
  is_last_admin boolean;
  v_admin_id    uuid;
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

  for v_admin_id in
    select id from public.profiles where role = 'admin' order by id for update
  loop
    null;
  end loop;

  select plan, role into target_plan, target_role
    from public.profiles
   where id = p_user_id
   for update;

  if target_plan is null then
    raise exception 'No profile for user %', p_user_id;
  end if;

  if p_role is not null and p_role <> target_role and p_role <> 'admin' then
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

create or replace function public.enforce_challenge_limit()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  used_n int;
begin
  perform 1
    from public.profiles
   where id = new.user_id
   for update;

  select count(*) into used_n
    from public.challenges
   where user_id = new.user_id;

  if used_n >= 1000 then
    raise exception 'The maximum number of challenges per account is 1000'
      using errcode = 'check_violation';
  end if;

  return new;
end;
$$;

drop trigger if exists challenges_enforce_limit on public.challenges;
create trigger challenges_enforce_limit
  before insert on public.challenges
  for each row execute function public.enforce_challenge_limit();

revoke all on function public.enforce_challenge_limit() from public;

revoke update (email)
  on public.profiles from authenticated;

create or replace function public.get_audit_log(p_limit int default 50)
returns table (
  created_at  timestamptz,
  actor_email text,
  action      text,
  details     jsonb
)
language sql
security definer
set search_path = public
as $$
  select a.created_at,
         coalesce(u.email, 'deleted user') as actor_email,
         a.action,
         a.details
    from public.admin_audit_log a
    left join auth.users u on u.id = a.actor_id
   where public.is_admin()
   order by a.created_at desc
   limit least(greatest(p_limit, 1), 200);
$$;

revoke all on function public.get_audit_log(int) from public;
grant execute on function public.get_audit_log(int) to authenticated;

create or replace function public.admin_update_site_settings(
  p_key   text,
  p_value text
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  acting_admin uuid := auth.uid();
begin
  if acting_admin is null then
    raise exception 'Not authenticated';
  end if;

  if not public.is_admin() then
    raise exception 'Only admins can change site settings';
  end if;

  if p_key not in (
    'heroTitle', 'heroSubtitle', 'heroMicro',
    'featuresTitle', 'pricingTitle', 'pricingSubtitle', 'pricingNote',
    'ctaTitle', 'ctaSubtitle', 'footerNote', 'disclaimer'
  ) then
    raise exception 'Unknown setting key';
  end if;

  if p_key is null or char_length(p_key) > 60 then
    raise exception 'Invalid setting key';
  end if;
  if char_length(p_value) > 4000 then
    raise exception 'Value too long (max 4000 characters)';
  end if;

  insert into public.site_settings (key, value)
  values (p_key, p_value)
  on conflict (key) do update set value = excluded.value;

  insert into public.admin_audit_log (action, actor_id, details)
  values ('admin_update_site_settings', acting_admin,
          jsonb_build_object('key', p_key, 'value_length', char_length(p_value)));
end;
$$;

revoke all on function public.admin_update_site_settings(text, text) from public;
grant execute on function public.admin_update_site_settings(text, text) to authenticated;

-- ============================================================================
-- Danach im selben Editor-Fenster: supabase/verify_security.sql einspielen.
-- Erwartung: nur PASS-Zeilen, Abschluss 'Security regression: N checks, 0 failed'.
-- ============================================================================
