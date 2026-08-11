-- FRBacktest: explicit deny policy for admin_audit_log (linter finding 0008).
--
-- The table is intentionally reachable ONLY through the is_admin()-gated
-- SECURITY DEFINER functions (get_audit_log reads, admin_update_* write).
-- RLS without any policy already blocks the API, but an explicit DENY policy
-- documents the intent and satisfies the linter.

create policy "admin_audit_log_deny_api"
  on public.admin_audit_log
  for all
  to anon, authenticated
  using (false)
  with check (false);
