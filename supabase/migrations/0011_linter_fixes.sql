-- FRBacktest: supabase database linter fixes (WARN findings)
--
-- 1. function_search_path_mutable: pin the search_path on trigger helpers.
-- 2. anon/authenticated_security_definer_function_executable: revoke EXECUTE
--    from roles that must not call the SECURITY DEFINER functions directly.
--    Trigger functions run via triggers (no EXECUTE needed); admin RPCs keep
--    the `authenticated` grant for the admin console. is_admin() is NOT
--    touched: RLS policies call it, so anon/authenticated must keep EXECUTE.

-- 1. touch_updated_at: trigger helper, does not resolve schema objects.
create or replace function public.touch_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- 2. Admin-only RPCs: anonymous callers must not invoke them.
revoke execute on function public.admin_update_profile(uuid, public.plan_tier, public.user_role) from anon;
revoke execute on function public.admin_update_site_settings(text, text) from anon;
revoke execute on function public.get_audit_log(int) from anon;

-- delete_own_account(): needs a signed-in identity (auth.uid()).
revoke execute on function public.delete_own_account() from anon;

-- 3. Trigger-only functions: no role should call them via RPC at all.
revoke execute on function public.enforce_challenge_limit() from anon, authenticated;
revoke execute on function public.enforce_journal_limit() from anon, authenticated;
revoke execute on function public.enforce_session_limits() from anon, authenticated;
revoke execute on function public.handle_new_user() from anon, authenticated;

-- is_admin() intentionally keeps its grants: RLS policies depend on it.
