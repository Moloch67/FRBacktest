# FRBacktest — Security Fixes & Legal Compliance Report

Date: 09 August 2026 · English · Companion docs: `SECURITY-AUDIT.md` (full 40-point audit), `COMPLIANCE.md` (legal checklist mapping)

## 1. Legal & Compliance (completed)

| Item | Status | Where |
|---|---|---|
| Impressum (German imprint, §5 DDG) | ✅ built | `/impressum` — `src/pages/legal/ImpressumPage.tsx` |
| Privacy policy (GDPR/DSGVO) | ✅ built | `/datenschutz` — data categories, Art. 28 processor (Supabase), retention, user rights |
| Terms & Conditions (AGB) | ✅ built | `/agb` — incl. no-advice clause, backtesting liability disclaimer, liability limits |
| Cookie policy + settings + revocation | ✅ built | `/cookies` — full storage-key table, consent status, one-click revoke |
| Right of withdrawal (Widerruf) | ✅ built | `/widerruf` — 14-day template + subscription cancellation |
| Cookie consent banner | ✅ built | `src/components/CookieBanner.tsx` — appears on every page until decided; consent stored as `frb:cookie-consent` |
| Account page | ✅ built | `/account` — profile, JSON data export (Art. 20 DSGVO portability), account deletion |
| Account deletion | ✅ built | Two-step confirm (type `DELETE`) → `delete_own_account()` RPC (migration `0006`) wipes auth user; all rows cascade |
| Risk disclaimers | ✅ built | Landing footer (hypothetical-performance + leveraged-products warning), Replay page, AGB §4–5 |
| Footer legal links | ✅ built | Landing page + app sidebar |
| Checklist mapping doc | ✅ built | `COMPLIANCE.md` — every checklist point: implemented / external / open |

**⚠️ Before going live:** fill in the operator placeholders (name, address, email, VAT ID) in `src/pages/legal/legalInfo.ts` and have the legal texts reviewed by a lawyer. External items not in code: VAT/Stripe setup (no payments exist yet), Dukascopy data license, DPA confirmation with Supabase, breach-notification plan.

## 2. Security Fixes (completed)

**Architecture fact:** there is no custom backend — the React SPA talks directly to Supabase. All authorization is enforced in the database layer (RLS policies, triggers, SECURITY DEFINER functions), which is the correct trust boundary. The audit found the RLS design solid; the fixes below close the remaining gaps.

| # | Fix | Detail |
|---|---|---|
| 1 | Admin audit trail + RPC | Migration `0007_security_hardening.sql`: new `admin_audit_log` table + `admin_update_profile()` RPC. Plan/role changes now require a real admin (checked server-side), log actor/target/old/new values, and reject demoting the last admin |
| 2 | AdminPage hardened | `src/pages/AdminPage.tsx` calls the audited RPC instead of direct table updates |
| 3 | Column-level write protection | Clients can no longer update `plan`, `role`, `plan_expires_at`, `id`, `user_id`, `created_at`, `updated_at` — even with a crafted SQL/API request (defense in depth under RLS) |
| 4 | Input bounds (DoS/storage) | Check constraints: display name ≤60, session name ≤120, notes ≤5000, trades ≤500 entries, tags ≤12×60, setup ≤120, emotion ≤40, challenge name ≤120 |
| 5 | Race-condition fix | Plan-limit triggers now lock the user's profile row (`SELECT … FOR UPDATE`) — two parallel saves can no longer exceed session/journal caps |
| 6 | Trigger functions locked down | `enforce_session_limits`, `enforce_journal_limit`, `touch_updated_at`, `is_admin` are no longer executable by clients |
| 7 | Account deletion audited | `delete_own_account` now writes an audit entry before deleting |
| 8 | Security headers + CSP | `public/_headers` (Netlify/Cloudflare Pages) + `vercel.json`: strict CSP (`script-src 'self'`, `frame-ancestors 'none'`), HSTS, `nosniff`, Referrer-/Permissions-Policy |
| 9 | Honest data labeling | Sidebar now says "Dukascopy snapshot data" (data is static pre-fetched JSON, not live) |
| 10 | Schema reference synced | `supabase/schema.sql` now mirrors all 7 migrations (it was missing 0006) |

**Verified already secure (no change needed):**
- RLS enabled on all 5 tables; every read/write checked against `auth.uid()` (no IDOR/BOLA)
- No `eval`/`exec`/`dangerouslySetInnerHTML` — no XSS or code-execution surface
- No file uploads, no server-side URL fetching → no SSRF/path-traversal surface
- No secrets in the repo; `.env.local` gitignored; only the (public-by-design) Supabase anon key ships in the bundle; no service-role key anywhere
- Plan gating enforced server-side (DB triggers + expiry fallback to free)
- Passwords: handled by Supabase Auth (hashed server-side), never logged or exposed
- CSRF not applicable (bearer-token auth, no cookies)

## 3. Remaining items before launch (external/config, not code)

| Item | Type |
|---|---|
| Fill legalInfo.ts placeholders + lawyer review | legal |
| Enable MFA for admin accounts (Supabase TOTP) | config |
| Restrict Supabase CORS/site/redirect URLs to the live domain | config |
| Revert `UNLOCK_ALL_FOR_TESTING` (authStore) + migration `0005` | code/config |
| Replace `YOUR-PROJECT-REF` in `_headers`/`vercel.json` with the real Supabase ref | config |
| Run `npm audit`, SAST/DAST, secret scan, penetration test | external |
| Backups/PITR, monitoring, breach-plan, Git repo + branch protection + Dependabot | external |
