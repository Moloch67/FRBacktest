-- FRBacktest: revert 0005_testing_unlock_all.sql (test unlock accidentally
-- applied to production).
--
-- Restores the production defaults from 0002/0003:
--   - new profiles default to the 'free' plan
--   - plan_limits back to free=3, pro=50, elite=-1
--   - 'free' and 'pro' lose the '*' wildcard market, elite keeps it
--
-- Existing user plans are NOT touched (business decision, see 0005 comment).

alter table public.profiles
  alter column plan set default 'free';

update public.plan_limits set max_sessions = 3   where plan = 'free';
update public.plan_limits set max_sessions = 50  where plan = 'pro';
update public.plan_limits set max_sessions = -1  where plan = 'elite';

delete from public.plan_markets
 where symbol = '*'
   and plan in ('free', 'pro');