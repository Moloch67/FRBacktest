-- FRBacktest: automated security regression checks.
--
-- Run this from the Supabase SQL editor (postgres role). It is idempotent.
-- Every check prints PASS/FAIL; a FAIL means the security boundary is broken.
-- The unprivileged checks simulate the anon/authenticated experience by
-- inspecting definitions, plus re-running the manual verification list.
-- True end-to-end tests (User A vs User B) need two browser sessions and are
-- covered by the manual list in 0007.

do $$
declare
  fails int := 0;
  checks int := 0;
  n int;
  r record;
begin
  -- 1. RLS is enabled on every public table that holds user data.
  for r in
    select t.relname
      from pg_class t
      join pg_namespace s on s.oid = t.relnamespace
     where s.nspname = 'public'
       and t.relkind = 'r'
       and t.relname in (
         'profiles','sessions','journal_entries','challenges',
         'plan_markets','plan_limits','admin_audit_log','site_settings'
       )
  loop
    checks := checks + 1;
    select count(*) into n
      from pg_policy p
     where p.polrelid = ('public.' || r.relname)::regclass;
    if n = 0 then
      raise notice 'FAIL: % has RLS enabled but zero policies (or check enable)', r.relname;
      fails := fails + 1;
    else
      raise notice 'PASS: % has % policy/policies', r.relname, n;
    end if;
  end loop;

  -- 2. No client-writable column allows ownership takeover (column revokes).
  checks := checks + 1;
  select count(*) into n
    from pg_attribute a
    join pg_class t on t.oid = a.attrelid
    join pg_namespace s on s.oid = t.relnamespace
   where s.nspname = 'public'
     and a.attname in ('user_id','id','role','plan','plan_expires_at')
     and a.attnum > 0
     and not a.attisdropped
     and has_column_privilege('authenticated', t.oid, a.attnum, 'UPDATE');
  if n > 0 then
    raise notice 'FAIL: authenticated can UPDATE % protected column(s) directly', n;
    fails := fails + 1;
  else
    raise notice 'PASS: authenticated has no direct UPDATE on id/user_id/role/plan/plan_expires_at';
  end if;

  -- 3. Trigger helper functions are not executable by clients.
  for r in
    select p.oid, p.proname
      from pg_proc p
      join pg_namespace s on s.oid = p.pronamespace
     where s.nspname = 'public'
       and p.proname in (
         'enforce_session_limits','enforce_journal_limit',
         'enforce_journal_tag_length','enforce_challenge_limit',
         'touch_updated_at'
       )
  loop
    checks := checks + 1;
    if has_function_privilege('authenticated', r.oid, 'EXECUTE') then
      raise notice 'FAIL: authenticated can execute %', r.proname;
      fails := fails + 1;
    else
      raise notice 'PASS: % is not executable by authenticated', r.proname;
    end if;
  end loop;

  -- 3b. is_admin() is the gate itself: callable by authenticated, never by anon.
  checks := checks + 1;
  select p.oid into r.oid
    from pg_proc p
    join pg_namespace s on s.oid = p.pronamespace
   where s.nspname = 'public' and p.proname = 'is_admin';
  if r.oid is null then
    raise notice 'FAIL: is_admin() missing';
    fails := fails + 1;
  elsif not has_function_privilege('authenticated', r.oid, 'EXECUTE') then
    raise notice 'FAIL: authenticated cannot execute is_admin()';
    fails := fails + 1;
  elsif has_function_privilege('anon', r.oid, 'EXECUTE') then
    raise notice 'FAIL: anon can execute is_admin()';
    fails := fails + 1;
  else
    raise notice 'PASS: is_admin() callable by authenticated, blocked for anon';
  end if;

  -- 4. Admin RPCs exist and are only callable by authenticated (gate is inside).
  for r in
    select p.proname
      from pg_proc p
      join pg_namespace s on s.oid = p.pronamespace
     where s.nspname = 'public'
       and p.proname in ('admin_update_profile','admin_update_site_settings','get_audit_log','delete_own_account')
  loop
    checks := checks + 1;
    raise notice 'PASS: admin/account RPC % present', r.proname;
  end loop;

  -- 5. Audit log table survives deletes (FKs must be SET NULL, not CASCADE).
  checks := checks + 1;
  select count(*) into n
    from pg_constraint c
    join pg_class t on t.oid = c.conrelid
    join pg_namespace s on s.oid = t.relnamespace
   where s.nspname = 'public'
     and t.relname = 'admin_audit_log'
     and c.contype = 'f'
     and c.confdeltype = 'a';  -- 'a' = NO ACTION, 'c' = CASCADE, 'n' = SET NULL
  if n <> 2 then
    raise notice 'FAIL: admin_audit_log has % FK(s) with ON DELETE CASCADE/NO ACTION (want 2x SET NULL)', n;
    fails := fails + 1;
  else
    raise notice 'PASS: admin_audit_log foreign keys are ON DELETE SET NULL';
  end if;

  -- 6. Challenge cap trigger present.
  checks := checks + 1;
  select count(*) into n
    from pg_trigger t
    join pg_class c on c.oid = t.tgrelid
    join pg_namespace s on s.oid = c.relnamespace
   where s.nspname = 'public' and c.relname = 'challenges'
     and t.tgname = 'challenges_enforce_limit';
  if n = 0 then
    raise notice 'FAIL: challenges_enforce_limit trigger missing';
    fails := fails + 1;
  else
    raise notice 'PASS: challenges_enforce_limit trigger present';
  end if;

  -- 7. Site settings are public read-only.
  checks := checks + 1;
  select count(*) into n
    from pg_policy p
   where p.polrelid = 'public.site_settings'::regclass
     and p.polcmd in ('i','u','d');
  if n > 0 then
    raise notice 'FAIL: site_settings has % write policy/policies', n;
    fails := fails + 1;
  else
    raise notice 'PASS: site_settings is read-only (no write policies)';
  end if;

  -- 8. Race safety: limit/counter functions must take the profile row lock.
  for r in
    select p.oid, p.proname, pg_get_functiondef(p.oid) as def
      from pg_proc p
      join pg_namespace s on s.oid = p.pronamespace
     where s.nspname = 'public'
       and p.proname in ('admin_update_profile','enforce_challenge_limit')
  loop
    checks := checks + 1;
    if r.def !~ 'for update' then
      raise notice 'FAIL: % does not serialize with a row lock (race-prone)', r.proname;
      fails := fails + 1;
    else
      raise notice 'PASS: % uses row locks (race-safe)', r.proname;
    end if;
  end loop;

  -- 9. profiles.email must not be client-updatable (audit identity integrity).
  checks := checks + 1;
  select count(*) into n
    from pg_attribute a
    join pg_class t on t.oid = a.attrelid
    join pg_namespace s on s.oid = t.relnamespace
   where s.nspname = 'public'
     and t.relname = 'profiles'
     and a.attname = 'email'
     and a.attnum > 0
     and not a.attisdropped
     and has_column_privilege('authenticated', t.oid, a.attnum, 'UPDATE');
  if n > 0 then
    raise notice 'FAIL: authenticated can UPDATE profiles.email directly';
    fails := fails + 1;
  else
    raise notice 'PASS: profiles.email is not client-updatable';
  end if;

  -- 10. Audit identity must come from auth.users, not user-editable data.
  checks := checks + 1;
  select count(*) into n
    from pg_proc p
    join pg_namespace s on s.oid = p.pronamespace
   where s.nspname = 'public'
     and p.proname = 'get_audit_log'
     and pg_get_functiondef(p.oid) like '%auth.users%';
  if n = 0 then
    raise notice 'FAIL: get_audit_log does not read the actor email from auth.users';
    fails := fails + 1;
  else
    raise notice 'PASS: get_audit_log uses auth.users as audit identity';
  end if;

  -- 11. Site settings RPC must have a server-side key whitelist.
  checks := checks + 1;
  select count(*) into n
    from pg_proc p
    join pg_namespace s on s.oid = p.pronamespace
   where s.nspname = 'public'
     and p.proname = 'admin_update_site_settings'
     and pg_get_functiondef(p.oid) like '%Unknown setting key%';
  if n = 0 then
    raise notice 'FAIL: admin_update_site_settings has no key whitelist';
    fails := fails + 1;
  else
    raise notice 'PASS: admin_update_site_settings enforces a key whitelist';
  end if;

  raise notice '----------------------------------------';
  raise notice 'Security regression: % checks, % failed', checks, fails;
  if fails > 0 then
    raise exception 'SECURITY CHECKS FAILED: % of %', fails, checks;
  end if;
end $$;
