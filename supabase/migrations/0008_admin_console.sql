-- FRBacktest: admin console backend.
--
--   1. site_settings: marketing texts editable from the secret admin console
--      (public read-only, writes only through the admin RPC).
--   2. admin_update_site_settings(): SECURITY DEFINER, is_admin() gate, audited.
--   3. get_audit_log(): SECURITY DEFINER, admin-only read of admin_audit_log.
--
-- Safe to run more than once.

-- ---------------------------------------------------------------------------
-- 1. Site settings (public marketing content)
-- ---------------------------------------------------------------------------

create table if not exists public.site_settings (
  key        text primary key,
  value      text not null,
  updated_at timestamptz not null default now()
);

-- Public read: the landing page renders these, and they are not sensitive.
-- No insert/update/delete policies: only admin_update_site_settings() writes.
alter table public.site_settings enable row level security;

drop policy if exists site_settings_select_public on public.site_settings;
create policy site_settings_select_public
  on public.site_settings for select
  using (true);

-- ---------------------------------------------------------------------------
-- 2. Update a setting (admin only, audited)
-- ---------------------------------------------------------------------------

create or replace function public.admin_update_site_settings(
  p_key   text,
  p_value text
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  acting_admin uuid := auth.uid();
begin
  if acting_admin is null then
    raise exception 'Not authenticated';
  end if;

  if not public.is_admin() then
    raise exception 'Only admins can change site settings';
  end if;

  if p_key is null or char_length(p_key) > 60 then
    raise exception 'Invalid setting key';
  end if;
  if char_length(p_value) > 4000 then
    raise exception 'Value too long (max 4000 characters)';
  end if;

  insert into public.site_settings (key, value)
  values (p_key, p_value)
  on conflict (key) do update set value = excluded.value;

  insert into public.admin_audit_log (action, actor_id, details)
  values ('admin_update_site_settings', acting_admin,
          jsonb_build_object('key', p_key, 'value_length', char_length(p_value)));
end;
$$;

revoke all on function public.admin_update_site_settings(text, text) from public;
grant execute on function public.admin_update_site_settings(text, text) to authenticated;

-- ---------------------------------------------------------------------------
-- 3. Audit log reader (admin only)
-- ---------------------------------------------------------------------------

create or replace function public.get_audit_log(p_limit int default 50)
returns table (
  created_at  timestamptz,
  actor_email text,
  action      text,
  details     jsonb
)
language sql
security definer
set search_path = public
as $$
  select a.created_at,
         coalesce(p.email, 'deleted user') as actor_email,
         a.action,
         a.details
    from public.admin_audit_log a
    left join public.profiles p on p.id = a.actor_id
   where public.is_admin()
   order by a.created_at desc
   limit least(greatest(p_limit, 1), 200);
$$;

revoke all on function public.get_audit_log(int) from public;
grant execute on function public.get_audit_log(int) to authenticated;
