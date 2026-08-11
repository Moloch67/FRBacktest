-- FRBacktest: fix infinite recursion in profiles_update_own (regression from
-- 0017). A self-referencing subquery on profiles inside the WITH CHECK clause
-- re-triggers the SELECT policy on the same table. Move the plan/role guard
-- into a SECURITY DEFINER helper that reads profiles without RLS.

create or replace function public.profile_plan_role_guard(p_plan public.plan_tier, p_role public.user_role)
returns boolean
language sql
security definer
set search_path = ''
as $$
  select p_plan = (select plan from public.profiles where id = (select auth.uid()))
     and p_role = (select role from public.profiles where id = (select auth.uid()));
$$;

revoke all on function public.profile_plan_role_guard(public.plan_tier, public.user_role) from anon, authenticated;

alter policy "profiles_update_own" on public.profiles
  using ((select auth.uid()) = id or public.is_admin())
  with check (
    public.is_admin()
    or (
      (select auth.uid()) = id
      and public.profile_plan_role_guard(plan, role)
    )
  );
