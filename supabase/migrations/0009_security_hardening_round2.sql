-- FRBacktest: security hardening round 2 (audit findings).
--
--   1. admin_audit_log must survive account deletion. Previously
--      actor_id/target_id were ON DELETE CASCADE, so delete_own_account()
--      erased its own audit row (and deleting an admin erased their history)
--      -- the trail vanished exactly when it mattered. Now the row stays and
--      the ids go NULL ("deleted user" in get_audit_log).
--   2. Cap challenges per account so a rogue client cannot grow storage
--      without bound (sessions/journal are already capped by plan triggers).
--
-- Safe to run more than once.

-- ---------------------------------------------------------------------------
-- 1. Audit log: keep rows, drop the cascade.
-- ---------------------------------------------------------------------------

alter table public.admin_audit_log
  alter column actor_id drop not null;

do $$
begin
  if exists (
    select 1 from pg_constraint
    where conname = 'admin_audit_log_actor_id_fkey'
      and conrelid = 'public.admin_audit_log'::regclass
  ) then
    alter table public.admin_audit_log
      drop constraint admin_audit_log_actor_id_fkey;
  end if;

  if exists (
    select 1 from pg_constraint
    where conname = 'admin_audit_log_target_id_fkey'
      and conrelid = 'public.admin_audit_log'::regclass
  ) then
    alter table public.admin_audit_log
      drop constraint admin_audit_log_target_id_fkey;
  end if;
end $$;

alter table public.admin_audit_log
  add constraint admin_audit_log_actor_id_fkey
  foreign key (actor_id) references auth.users (id) on delete set null;

alter table public.admin_audit_log
  add constraint admin_audit_log_target_id_fkey
  foreign key (target_id) references auth.users (id) on delete set null;

-- ---------------------------------------------------------------------------
-- 2. Challenge row cap (abuse resistance, mirrors the session/journal caps).
-- ---------------------------------------------------------------------------

create or replace function public.enforce_challenge_limit()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  used_n int;
begin
  select count(*) into used_n
    from public.challenges
   where user_id = new.user_id;

  if used_n >= 1000 then
    raise exception 'The maximum number of challenges per account is 1000'
      using errcode = 'check_violation';
  end if;

  return new;
end;
$$;

drop trigger if exists challenges_enforce_limit on public.challenges;
create trigger challenges_enforce_limit
  before insert on public.challenges
  for each row execute function public.enforce_challenge_limit();

revoke all on function public.enforce_challenge_limit() from public;

-- Manual verification (run as the matching role):
--   1. delete_own_account() -> the audit row survives with actor_id NULL.
--   2. Inserting the 1001st challenge -> 'The maximum number of challenges...'.
