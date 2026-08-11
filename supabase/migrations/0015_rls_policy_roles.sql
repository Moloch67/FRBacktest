-- FRBacktest: remove the remaining anon-reachable SECURITY DEFINER surface
-- (linter findings 0028/0029 for check_contact_rate_limit and is_admin).
--
-- 1. check_contact_rate_limit(): trigger-only helper. Triggers do not require
--    EXECUTE privileges, so drop every grant (PUBLIC default + anon/authenticated).
-- 2. All RLS policies that evaluate is_admin() were targeted at the `public`
--    role (i.e. everyone). Anonymous sessions can never satisfy them
--    (auth.uid() IS NULL, is_admin() = false), so restricting them to
--    `authenticated` changes no visible behaviour while allowing us to revoke
--    anon's EXECUTE on is_admin().

-- 1. Trigger helper: not callable via RPC by anyone.
revoke all on function public.check_contact_rate_limit() from public, anon, authenticated;

-- 2. RLS policies that depend on is_admin() -> signed-in users only.
alter policy "profiles_select_own" on public.profiles to authenticated;
alter policy "profiles_update_admin" on public.profiles to authenticated;
alter policy "journal_select_own" on public.journal_entries to authenticated;
alter policy "journal_delete_own" on public.journal_entries to authenticated;
alter policy "challenges_select_own" on public.challenges to authenticated;
alter policy "challenges_delete_own" on public.challenges to authenticated;
alter policy "sessions_select_own" on public.sessions to authenticated;
alter policy "sessions_delete_own" on public.sessions to authenticated;

-- 3. Anonymous users may no longer invoke is_admin().
revoke all on function public.is_admin() from anon;
