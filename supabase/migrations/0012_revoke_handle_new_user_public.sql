-- FRBacktest: supabase database linter fixes, round 2
--
-- handle_new_user() is a trigger-only function (fires on auth.users INSERT).
-- Trigger execution runs with the trigger owner's rights, so no EXECUTE grant
-- is required. The default PUBLIC EXECUTE grant (inherited by anon and
-- authenticated) is what the linter flags, so revoke it from PUBLIC.

revoke execute on function public.handle_new_user() from public;
revoke execute on function public.handle_new_user() from anon;
revoke execute on function public.handle_new_user() from authenticated;
