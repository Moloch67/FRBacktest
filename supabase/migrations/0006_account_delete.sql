-- Client-side account deletion.
--
-- The anon key cannot delete from auth.users, so a SECURITY DEFINER function
-- owned by postgres does it. Every app table references auth.users with
-- ON DELETE CASCADE, so the profile, journal entries, sessions and challenges
-- are removed automatically in the same transaction.

create or replace function public.delete_own_account()
returns void
language sql
security definer
set search_path = ''
as $$
  delete from auth.users where id = auth.uid();
$$;

revoke all on function public.delete_own_account() from public;
grant execute on function public.delete_own_account() to authenticated;
