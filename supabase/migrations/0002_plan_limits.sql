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
