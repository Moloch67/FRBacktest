-- FRBacktest: contact form storage.
-- The landing contact page writes enquiries here (insert-only, public).
-- Select/update is limited to service role / postgres (admin reads later).

create table if not exists public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  name text not null,
  email text not null,
  subject text not null default '',
  message text not null,
  read boolean not null default false
);

alter table public.contact_messages enable row level security;

-- Anonymous visitors can submit the form; nobody reads the table via the API.
create policy "contact_messages_insert_public"
  on public.contact_messages
  for insert
  to anon, authenticated
  with check (true);

revoke all on table public.contact_messages from anon, authenticated;
grant insert on table public.contact_messages to anon, authenticated;
