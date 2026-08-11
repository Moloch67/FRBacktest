-- FRBacktest: harden the public contact form (linter finding 0024).
--
-- Previously the INSERT policy used `with check (true)`, so anyone (including
-- anonymous callers) could insert unlimited rows. Now:
--   1. Input validation is enforced by table CHECK constraints (applies to
--      every write path, including service_role).
--   2. The INSERT policy requires `read = false` (visitors cannot forge
--      `read = true` and hide messages from the admin).
--   3. A rate-limit trigger allows max 5 submissions per email per hour.

-- 1. Validation constraints.
alter table public.contact_messages
  add constraint contact_messages_name_len
    check (length(btrim(name)) between 2 and 100),
  add constraint contact_messages_email_valid
    check (email ~* '^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$'),
  add constraint contact_messages_subject_len
    check (length(subject) <= 200),
  add constraint contact_messages_message_len
    check (length(btrim(message)) between 10 and 5000);

-- 2. Stricter insert policy.
drop policy if exists "contact_messages_insert_public" on public.contact_messages;
create policy "contact_messages_insert_public"
  on public.contact_messages
  for insert
  to anon, authenticated
  with check (read = false);

-- 3. Rate limit: max 5 submissions per email address per hour.
-- SECURITY DEFINER so the trigger can count rows despite anon lacking SELECT.
-- search_path pinned; EXECUTE revoked so it is not callable via RPC.
create or replace function public.check_contact_rate_limit()
returns trigger
language plpgsql
set search_path = ''
security definer
as $$
declare
  recent_count int;
begin
  if new.email is null or btrim(new.email) = '' then
    raise exception 'email is required';
  end if;
  new.email := lower(new.email);
  select count(*)
    into recent_count
    from public.contact_messages
   where email = new.email
     and created_at > now() - interval '1 hour';
  if recent_count >= 5 then
    raise exception 'too many messages from this address, please try again later';
  end if;
  return new;
end;
$$;

revoke execute on function public.check_contact_rate_limit() from anon, authenticated;

drop trigger if exists contact_messages_rate_limit on public.contact_messages;
create trigger contact_messages_rate_limit
  before insert on public.contact_messages
  for each row execute function public.check_contact_rate_limit();
