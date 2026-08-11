-- FRBacktest: index housekeeping (linter findings 0001 + 0005).
--
-- 1. Add covering indexes for foreign keys that lacked one:
--    admin_audit_log(target_id), challenges(session_id), journal_entries(session_id)
-- 2. Drop indexes that have never been used (pg_stat reports zero usage):
--    profiles_plan_idx, journal_entries_tags_idx -- both add write overhead
--    on hot paths (every journal insert/update) without any read benefit.

create index if not exists admin_audit_log_target_id_idx on public.admin_audit_log(target_id);
create index if not exists challenges_session_id_idx on public.challenges(session_id);
create index if not exists journal_entries_session_id_idx on public.journal_entries(session_id);

drop index if exists public.profiles_plan_idx;
drop index if exists public.journal_entries_tags_idx;
