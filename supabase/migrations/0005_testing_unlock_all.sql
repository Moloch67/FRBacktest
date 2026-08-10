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
