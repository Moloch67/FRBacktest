-- FRBacktest: RLS performance fixes (linter findings 0003 + 0006).
--
-- 1. auth_rls_initplan: call auth.uid() via (select auth.uid()) so it becomes
--    an init plan, evaluated once per query instead of once per row.
-- 2. multiple_permissive_policies: profiles has two permissive UPDATE policies
--    for authenticated (profiles_update_admin + profiles_update_own). Merge
--    them into one with equivalent semantics: admins may update any row,
--    regular users only their own row without changing plan/role.

-- challenges
alter policy "challenges_select_own" on public.challenges
  using ((select auth.uid()) = user_id or public.is_admin());
alter policy "challenges_insert_own" on public.challenges
  with check ((select auth.uid()) = user_id);
alter policy "challenges_update_own" on public.challenges
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
alter policy "challenges_delete_own" on public.challenges
  using ((select auth.uid()) = user_id or public.is_admin());

-- journal_entries
alter policy "journal_select_own" on public.journal_entries
  using ((select auth.uid()) = user_id or public.is_admin());
alter policy "journal_insert_own" on public.journal_entries
  with check ((select auth.uid()) = user_id);
alter policy "journal_update_own" on public.journal_entries
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
alter policy "journal_delete_own" on public.journal_entries
  using ((select auth.uid()) = user_id or public.is_admin());

-- sessions
alter policy "sessions_select_own" on public.sessions
  using ((select auth.uid()) = user_id or public.is_admin());
alter policy "sessions_insert_own" on public.sessions
  with check ((select auth.uid()) = user_id);
alter policy "sessions_update_own" on public.sessions
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
alter policy "sessions_delete_own" on public.sessions
  using ((select auth.uid()) = user_id or public.is_admin());

-- profiles: select + merged update policy (linter 0006)
alter policy "profiles_select_own" on public.profiles
  using ((select auth.uid()) = id or public.is_admin());
drop policy if exists "profiles_update_admin" on public.profiles;
alter policy "profiles_update_own" on public.profiles
  using ((select auth.uid()) = id or public.is_admin())
  with check (
    public.is_admin()
    or (
      (select auth.uid()) = id
      and plan = (select p.plan from public.profiles p where p.id = (select auth.uid()))
      and role = (select p.role from public.profiles p where p.id = (select auth.uid()))
    )
  );
