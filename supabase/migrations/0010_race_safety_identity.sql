-- FRBacktest: race-condition hardening + audit identity fix.
--
-- Findings from the FINAL SECURITY AUDIT (live exploit tests):
--
--   1. LAST-ADMIN RACE (Phase 4): admin_update_profile() checked the admin
--      count without locking. Two concurrent demotions could both pass the
--      check and leave the system with zero admins. Fix: lock every admin
--      profile row (stable order by id) inside the function, so concurrent
--      calls serialize.
--   2. CHALLENGE QUOTA RACE (Phase 7): enforce_challenge_limit() counted rows
--      without a lock, so two concurrent inserts could both pass the cap.
--      Fix: lock the user's profile row (same lock the session/journal limits
--      already take), serializing all per-user inserts.
--   3. PROFILE EMAIL (Phase 5): profiles.email was user-editable (no column
--      revoke) and get_audit_log() rendered it as the actor identity, so the
--      audit trail could display a forged identity. Fix: revoke UPDATE on the
--      column and read actor emails from auth.users (server-authoritative).
--   4. SITE SETTINGS (Phase 15): admin_update_site_settings() accepted any
--      key. Fix: server-side whitelist of the keys the UI manages.
--   5. get_audit_log() p_limit clamp verified (1..200) -- unchanged.
--
-- Safe to run more than once.

-- ---------------------------------------------------------------------------
-- 1. Last-admin protection: atomic via row locks in stable order.
-- ---------------------------------------------------------------------------

create or replace function public.admin_update_profile(
  p_user_id uuid,
  p_plan    public.plan_tier default null,
  p_role    public.user_role default null
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  acting_admin  uuid := auth.uid();
  target_plan   public.plan_tier;
  target_role   public.user_role;
  is_last_admin boolean;
  v_admin_id    uuid;
begin
  if acting_admin is null then
    raise exception 'Not authenticated';
  end if;

  if not public.is_admin() then
    raise exception 'Only admins can change plans or roles';
  end if;

  if p_user_id is null or (p_plan is null and p_role is null) then
    raise exception 'Nothing to update';
  end if;

  -- Serialize all admin role/plan changes: lock every admin profile row in a
  -- stable order. Two concurrent demotions now queue instead of both passing
  -- the count check (deadlock-free: identical lock order for all callers).
  for v_admin_id in
    select id from public.profiles where role = 'admin' order by id for update
  loop
    null; -- row lock acquired
  end loop;

  -- Lock the target row too (if it is an admin it is already locked by the
  -- loop above; re-locking within the same transaction is a no-op).
  select plan, role into target_plan, target_role
    from public.profiles
   where id = p_user_id
   for update;

  if target_plan is null then
    raise exception 'No profile for user %', p_user_id;
  end if;

  if p_role is not null and p_role <> target_role and p_role <> 'admin' then
    -- Guard: never leave the system without a single admin. The locks above
    -- make this check atomic against concurrent demotions.
    select count(*) = 1 and count(*) filter (where id = p_user_id) = 1
      into is_last_admin
      from public.profiles where role = 'admin';

    if is_last_admin then
      raise exception 'Cannot demote the last admin';
    end if;
  end if;

  update public.profiles
     set plan = coalesce(p_plan, plan),
         role = coalesce(p_role, role)
   where id = p_user_id;

  insert into public.admin_audit_log (action, actor_id, target_id, details)
  values (
    'admin_update_profile',
    acting_admin,
    p_user_id,
    jsonb_build_object(
      'plan', target_plan,
      'role', target_role,
      'plan_new', p_plan,
      'role_new', p_role
    )
  );
end;
$$;

-- ---------------------------------------------------------------------------
-- 2. Challenge quota: serialize per user with the profile row lock.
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
  -- Lock the user's profile row: identical to enforce_session_limits() and
  -- enforce_journal_limit(), so all per-user counters serialize on one lock.
  perform 1
    from public.profiles
   where id = new.user_id
   for update;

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

-- ---------------------------------------------------------------------------
-- 3. profiles.email: not user-editable; audit identity from auth.users.
-- ---------------------------------------------------------------------------

revoke update (email)
  on public.profiles from authenticated;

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
         coalesce(u.email, 'deleted user') as actor_email,
         a.action,
         a.details
    from public.admin_audit_log a
    left join auth.users u on u.id = a.actor_id
   where public.is_admin()
   order by a.created_at desc
   limit least(greatest(p_limit, 1), 200);
$$;

-- ---------------------------------------------------------------------------
-- 4. Site settings: server-side key whitelist.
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

  -- Whitelist: only the keys the UI manages (src/lib/siteSettings.ts).
  if p_key not in (
    'heroTitle', 'heroSubtitle', 'heroMicro',
    'featuresTitle', 'pricingTitle', 'pricingSubtitle', 'pricingNote',
    'ctaTitle', 'ctaSubtitle', 'footerNote', 'disclaimer'
  ) then
    raise exception 'Unknown setting key';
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

-- Manual verification (run as the matching role):
--   1. Two concurrent demotions of the last two admins -> exactly one succeeds,
--      the other gets 'Cannot demote the last admin' (or waits), never 0 admins.
--   2. Two concurrent 1001st challenge inserts -> only one succeeds.
--   3. update profiles set email = 'x' where id = own -> permission denied.
--   4. admin_update_site_settings('heroTitle', 'x') -> OK;
--      admin_update_site_settings('notAKey', 'x') -> 'Unknown setting key'.
--   5. get_audit_log() shows auth.users email even if profiles.email changes.
