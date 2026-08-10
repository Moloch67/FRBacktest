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
