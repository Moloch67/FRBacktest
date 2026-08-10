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
