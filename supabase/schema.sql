-- FRBacktest complete schema.
-- Paste this whole file into the Supabase SQL Editor and click Run.
-- Safe to run as many times as you like -- re-running changes nothing.

-- FRBacktest: users, plans, and roles
--
-- Run this in the Supabase SQL editor (Dashboard -> SQL Editor -> New query).
-- Safe to run more than once: everything here is idempotent, so a partial or
-- repeated run just picks up where it left off.

-- ---------------------------------------------------------------------------
-- Enums (create type has no IF NOT EXISTS, hence the guards)
-- ---------------------------------------------------------------------------

do $$
begin
  if not exists (select 1 from pg_type where typname = 'plan_tier') then
    create type public.plan_tier as enum ('free', 'pro', 'elite');
  end if;
  if not exists (select 1 from pg_type where typname = 'user_role') then
    create type public.user_role as enum ('user', 'admin');
  end if;
end
$$;

-- ---------------------------------------------------------------------------
-- Profiles: one row per auth user, holds the plan + role.
--
-- Plan lives here (not in the JWT) so an admin can change someone's tier and
-- it takes effect on their next request without them signing out.
-- ---------------------------------------------------------------------------

create table if not exists public.profiles (
  id            uuid primary key references auth.users (id) on delete cascade,
  email         text not null,
  display_name  text,
  plan          public.plan_tier not null default 'free',
  role          public.user_role not null default 'user',
  -- Set by the payment webhook later. Null = no expiry (free, or lifetime).
  plan_expires_at timestamptz,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

create index if not exists profiles_plan_idx on public.profiles (plan);
create index if not exists profiles_role_idx on public.profiles (role);

-- ---------------------------------------------------------------------------
-- Keep updated_at honest
-- ---------------------------------------------------------------------------

create or replace function public.touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists profiles_touch_updated_at on public.profiles;
create trigger profiles_touch_updated_at
  before update on public.profiles
  for each row execute function public.touch_updated_at();

-- ---------------------------------------------------------------------------
-- Auto-create a profile whenever someone signs up.
--
-- Everyone starts on 'free' / 'user'. Nothing the client sends can change that:
-- the insert happens server-side in this trigger.
-- ---------------------------------------------------------------------------

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, display_name)
  values (
    new.id,
    new.email,
    nullif(new.raw_user_meta_data ->> 'display_name', '')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- Admin check.
--
-- security definer so it can read profiles without tripping the RLS policies
-- that call it (which would recurse).
-- ---------------------------------------------------------------------------

create or replace function public.is_admin()
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

-- ---------------------------------------------------------------------------
-- Row level security
-- ---------------------------------------------------------------------------

alter table public.profiles enable row level security;

-- Read your own profile; admins read everyone's.
drop policy if exists profiles_select_own on public.profiles;
create policy profiles_select_own
  on public.profiles for select
  using (auth.uid() = id or public.is_admin());

-- Update your own profile, but NOT your plan or role. The `with check` compares
-- against the existing row, so any attempt to self-promote is rejected.
drop policy if exists profiles_update_own on public.profiles;
create policy profiles_update_own
  on public.profiles for update
  using (auth.uid() = id)
  with check (
    auth.uid() = id
    and plan = (select p.plan from public.profiles p where p.id = auth.uid())
    and role = (select p.role from public.profiles p where p.id = auth.uid())
  );

-- Admins can change anything, including plan and role.
drop policy if exists profiles_update_admin on public.profiles;
create policy profiles_update_admin
  on public.profiles for update
  using (public.is_admin())
  with check (public.is_admin());

-- No client-side inserts or deletes: the signup trigger owns creation, and
-- deleting an auth user cascades to the profile.

-- ---------------------------------------------------------------------------
-- Saved backtest sessions (so free-tier limits have something real to count).
-- ---------------------------------------------------------------------------

create table if not exists public.sessions (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users (id) on delete cascade,
  name        text not null,
  symbol      text not null,
  trades      jsonb not null default '[]'::jsonb,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create index if not exists sessions_user_id_idx
  on public.sessions (user_id, created_at desc);

drop trigger if exists sessions_touch_updated_at on public.sessions;
create trigger sessions_touch_updated_at
  before update on public.sessions
  for each row execute function public.touch_updated_at();

alter table public.sessions enable row level security;

drop policy if exists sessions_select_own on public.sessions;
create policy sessions_select_own
  on public.sessions for select
  using (auth.uid() = user_id or public.is_admin());

drop policy if exists sessions_insert_own on public.sessions;
create policy sessions_insert_own
  on public.sessions for insert
  with check (auth.uid() = user_id);

drop policy if exists sessions_update_own on public.sessions;
create policy sessions_update_own
  on public.sessions for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists sessions_delete_own on public.sessions;
create policy sessions_delete_own
  on public.sessions for delete
  using (auth.uid() = user_id or public.is_admin());


-- FRBacktest: server-side plan enforcement.
--
-- The React app also checks entitlements (src/config/plans.ts) so the UI can
-- show locks and upsells, but that's cosmetic -- anyone can edit client state.
-- These rules are the ones that actually hold.
--
-- Numbers here must match src/config/plans.ts. They're deliberately easy to
-- change: edit the values below, re-run, and edit the matching TS file.
--
-- Safe to run more than once.

-- ---------------------------------------------------------------------------
-- Which plan may use which market symbol.
-- ---------------------------------------------------------------------------

create table if not exists public.plan_markets (
  plan   public.plan_tier not null,
  symbol text not null,
  primary key (plan, symbol)
);

insert into public.plan_markets (plan, symbol) values
  ('free',  'EURUSD'),
  ('free',  'GBPUSD'),
  ('pro',   'EURUSD'),
  ('pro',   'GBPUSD'),
  ('pro',   'USDJPY'),
  ('pro',   'BTCUSD'),
  ('elite', '*')  -- '*' means every symbol
on conflict (plan, symbol) do nothing;

-- ---------------------------------------------------------------------------
-- How many saved sessions each plan gets. -1 = unlimited.
-- ---------------------------------------------------------------------------

create table if not exists public.plan_limits (
  plan          public.plan_tier primary key,
  max_sessions  int not null
);

insert into public.plan_limits (plan, max_sessions) values
  ('free',   3),
  ('pro',   50),
  ('elite', -1)
on conflict (plan) do update set max_sessions = excluded.max_sessions;

-- Both tables are public read-only reference data: the app needs them to render
-- the pricing/lock UI, and there's nothing sensitive in them.
alter table public.plan_markets enable row level security;
alter table public.plan_limits  enable row level security;

drop policy if exists plan_markets_read on public.plan_markets;
create policy plan_markets_read on public.plan_markets for select using (true);

drop policy if exists plan_limits_read on public.plan_limits;
create policy plan_limits_read on public.plan_limits for select using (true);

-- ---------------------------------------------------------------------------
-- Enforce both on insert.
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
  select p.plan, p.plan_expires_at
    into user_plan, expires_at
    from public.profiles p
   where p.id = new.user_id;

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

drop trigger if exists sessions_enforce_limits on public.sessions;
create trigger sessions_enforce_limits
  before insert on public.sessions
  for each row execute function public.enforce_session_limits();


-- FRBacktest: trading journal + saveable replay sessions.
--
-- Safe to run more than once.

-- ---------------------------------------------------------------------------
-- Sessions gain enough replay state to be restorable, not just a trade dump.
-- ---------------------------------------------------------------------------

alter table public.sessions
  add column if not exists start_index   int  not null default 100,
  add column if not exists current_index int  not null default 100,
  add column if not exists notes         text;

-- ---------------------------------------------------------------------------
-- Journal entries: one row per closed trade.
--
-- The trade numbers are denormalised copies rather than a reference into
-- sessions.trades, so a journal entry survives its session being deleted and
-- can be aggregated in SQL (win rate by tag, expectancy by setup, ...).
-- ---------------------------------------------------------------------------

create table if not exists public.journal_entries (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users (id) on delete cascade,
  session_id  uuid references public.sessions (id) on delete set null,

  -- Identifies the originating in-memory trade, so replaying the same session
  -- twice doesn't double-log. Unique per user.
  client_trade_id text not null,

  symbol      text not null,
  direction   text not null check (direction in ('long', 'short')),
  quantity    numeric not null,
  entry_price numeric not null,
  exit_price  numeric,
  stop_loss   numeric,
  take_profit numeric,
  entry_time  bigint not null,
  exit_time   bigint,
  duration    int,
  pnl         numeric,
  r_multiple  numeric,

  -- The journalling layer proper.
  setup       text,
  tags        text[] not null default '{}',
  emotion     text,
  rating      int check (rating between 1 and 5),
  notes       text,

  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create unique index if not exists journal_entries_user_trade_idx
  on public.journal_entries (user_id, client_trade_id);

create index if not exists journal_entries_user_time_idx
  on public.journal_entries (user_id, entry_time desc);

create index if not exists journal_entries_tags_idx
  on public.journal_entries using gin (tags);

drop trigger if exists journal_entries_touch_updated_at on public.journal_entries;
create trigger journal_entries_touch_updated_at
  before update on public.journal_entries
  for each row execute function public.touch_updated_at();

alter table public.journal_entries enable row level security;

drop policy if exists journal_select_own on public.journal_entries;
create policy journal_select_own
  on public.journal_entries for select
  using (auth.uid() = user_id or public.is_admin());

drop policy if exists journal_insert_own on public.journal_entries;
create policy journal_insert_own
  on public.journal_entries for insert
  with check (auth.uid() = user_id);

drop policy if exists journal_update_own on public.journal_entries;
create policy journal_update_own
  on public.journal_entries for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists journal_delete_own on public.journal_entries;
create policy journal_delete_own
  on public.journal_entries for delete
  using (auth.uid() = user_id or public.is_admin());

-- ---------------------------------------------------------------------------
-- Per-plan journal size cap, enforced server-side like the session limit.
-- Keep in sync with src/config/plans.ts.
-- ---------------------------------------------------------------------------

alter table public.plan_limits
  add column if not exists max_journal_entries int not null default -1;

update public.plan_limits set max_journal_entries = 50  where plan = 'free';
update public.plan_limits set max_journal_entries = -1  where plan = 'pro';
update public.plan_limits set max_journal_entries = -1  where plan = 'elite';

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
   where p.id = new.user_id;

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

drop trigger if exists journal_enforce_limit on public.journal_entries;
create trigger journal_enforce_limit
  before insert on public.journal_entries
  for each row execute function public.enforce_journal_limit();


-- FRBacktest: prop-firm challenge mode.
--
-- Safe to run more than once.

-- ---------------------------------------------------------------------------
-- One row per attempt at a funded-account style challenge.
--
-- Rules are copied onto the row rather than referenced, so changing your
-- preset later doesn't silently rewrite the terms of a past attempt.
-- ---------------------------------------------------------------------------

create table if not exists public.challenges (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users (id) on delete cascade,
  session_id  uuid references public.sessions (id) on delete set null,

  name        text not null,
  symbol      text not null,

  -- Rules, fixed at creation.
  account_size      numeric not null,
  profit_target_pct numeric not null,
  daily_loss_pct    numeric not null,
  max_drawdown_pct  numeric not null,
  min_trading_days  int not null default 0,

  -- Outcome.
  status        text not null default 'active'
                check (status in ('active', 'passed', 'failed', 'abandoned')),
  breach_reason text,
  final_equity  numeric,
  peak_equity   numeric,
  trading_days  int not null default 0,

  started_at  timestamptz not null default now(),
  ended_at    timestamptz
);

create index if not exists challenges_user_idx
  on public.challenges (user_id, started_at desc);

-- At most one running challenge per user: a second live attempt would make the
-- daily-loss and drawdown numbers ambiguous.
create unique index if not exists challenges_one_active_idx
  on public.challenges (user_id) where status = 'active';

alter table public.challenges enable row level security;

drop policy if exists challenges_select_own on public.challenges;
create policy challenges_select_own
  on public.challenges for select
  using (auth.uid() = user_id or public.is_admin());

drop policy if exists challenges_insert_own on public.challenges;
create policy challenges_insert_own
  on public.challenges for insert
  with check (auth.uid() = user_id);

drop policy if exists challenges_update_own on public.challenges;
create policy challenges_update_own
  on public.challenges for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists challenges_delete_own on public.challenges;
create policy challenges_delete_own
  on public.challenges for delete
  using (auth.uid() = user_id or public.is_admin());


-- TESTING ONLY: give everyone the top tier so all features and markets work
-- during testing, on both the client and the server.
--
-- This is deliberately its own migration so it's easy to find and reverse. The
-- revert block at the bottom puts things back to real plan gating.
--
-- Safe to run more than once.

-- New sign-ups start on elite instead of free...
alter table public.profiles alter column plan set default 'elite';

-- ...and everyone who already exists is bumped up.
update public.profiles set plan = 'elite';

-- Belt and suspenders: lift the saved-session and journal caps for every tier,
-- and let every tier trade every market, so nothing is blocked even if a row's
-- plan somehow isn't elite.
update public.plan_limits set max_sessions = -1, max_journal_entries = -1;

insert into public.plan_markets (plan, symbol) values
  ('free', '*'),
  ('pro',  '*')
on conflict (plan, symbol) do nothing;

-- ---------------------------------------------------------------------------
-- TO REVERT (run this block when you're done testing):
--
--   alter table public.profiles alter column plan set default 'free';
--   -- optionally: update public.profiles set plan = 'free' where role <> 'admin';
--   update public.plan_limits set max_sessions = 3,  max_journal_entries = 50 where plan = 'free';
--   update public.plan_limits set max_sessions = 50, max_journal_entries = -1 where plan = 'pro';
--   delete from public.plan_markets where symbol = '*' and plan in ('free','pro');
--
-- And set UNLOCK_ALL_FOR_TESTING = false in src/store/authStore.ts.
-- ---------------------------------------------------------------------------



-- ---------------------------------------------------------------------------
-- 0006_account_delete.sql -- client-side account deletion.
-- ---------------------------------------------------------------------------

create or replace function public.delete_own_account()
returns void
language sql
security definer
set search_path = ''
as $$
  delete from auth.users where id = auth.uid();
$$;

revoke all on function public.delete_own_account() from public;
grant execute on function public.delete_own_account() to authenticated;

-- ---------------------------------------------------------------------------
-- 0007_security_hardening.sql -- zero-trust hardening (see migration file for
-- full comments and the manual verification list).
-- ---------------------------------------------------------------------------
--   1. Bounded input sizes (check constraints) so one row can't blow up storage.
--   2. Column-level grants: clients can never update id/user_id/timestamps and
--   3. Race-safe plan-limit counters (row lock on the profile).
--   4. Privileged actions (plan/role changes, account deletion) go through
--   5. Trigger helper functions are no longer executable by clients.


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


revoke update (id, role, plan, plan_expires_at, created_at, updated_at)
  on public.profiles from authenticated;

revoke update (id, user_id, created_at, updated_at)
  on public.sessions from authenticated;
revoke update (id, user_id, created_at, updated_at)
  on public.journal_entries from authenticated;
revoke update (id, user_id)
  on public.challenges from authenticated;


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

  if not exists (
    select 1 from public.plan_markets m
     where m.plan = user_plan
       and (m.symbol = new.symbol or m.symbol = '*')
  ) then
    raise exception
      'Market % is not available on the % plan', new.symbol, user_plan
      using errcode = 'check_violation';
  end if;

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


revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to authenticated;

revoke all on function public.enforce_session_limits() from public;
revoke all on function public.enforce_journal_limit() from public;
revoke all on function public.touch_updated_at() from public;

-- ---------------------------------------------------------------------------
-- 0009_security_hardening_round2.sql -- audit follow-ups.
--   1. admin_audit_log survives account deletion (FKs -> SET NULL).
--   2. Cap challenges per account (1000).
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
-- 0010_race_safety_identity.sql -- audit round 3 (live exploit findings).
--   1. Last-admin protection is atomic (admin row locks in stable order).
--   2. Challenge quota serialized on the profile row lock.
--   3. profiles.email is no longer user-editable; audit identity = auth.users.
--   4. Site settings have a server-side key whitelist.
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

-- Manual verification (run each as the matching role):
--   1. User A can never see/edit User B's rows (policies).
--   2. update profiles set plan='elite' where id = own -> column-level revoked.
--   3. select public.enforce_journal_limit() -> permission denied.
--   4. select admin_update_profile(...) as a normal user -> 'Only admins...'.
--   5. An admin demoting the last admin -> 'Cannot demote the last admin'.
--   6. Free user racing two session saves -> only the allowed count succeeds.
--   7. delete_own_account removes the auth user and cascades every row.
