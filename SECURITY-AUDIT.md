# Security Audit — FRBacktest (Zero-Trust Review)

Datum: 09. August 2026 · Umfang: gesamte Codebasis, Supabase-Schema/RLS, Auth-Flows,
Client↔Backend-Kommunikation, Deployment-Config. Annahme: Angreifer kennt den Quellcode.

**Architektur-Fakten, die das Risikoprofil prägen:**
- Kein eigener Server: Client (React-SPA) spricht direkt mit Supabase (Auth + PostgREST + RLS).
  Es gibt keine eigene API, keine Edge Functions, kein Backend — der „Backend"-Sicherheitsposten
  ist zu 100 % RLS/PostgreSQL-Migrationscode.
- Keine Laufzeit-Drittanbieter: Marktdaten sind statische JSON-Snapshots in `public/data/`
  (gebaut von `scripts/fetch-data.mjs` zur Build-Zeit). Keine SSRF-Oberfläche, keine API-Keys
  von Drittanbietern im Client.
- Keine Zahlungen, keine Webhooks, keine Datei-Uploads, keine Nutzer-Code-Ausführung (Strategien
  werden nicht ausgeführt — nur simuliert). Diese Checklisten-Abschnitte sind daher „N/A"
  beziehungsweise vorgebaut.
- Anon-Key ist öffentlich (Design von Supabase): Jede Datenbank-Operation wird serverseitig
  durch RLS geprüft. Service-Role-Key existiert **nicht** im Repo (`.env.example` warnt davor).

---

## 1. Zero-Trust-Prinzipien
| Prüfung | Status | Befund |
|---|---|---|
| Frontend nie vertrauen | ✅ | Alle Schreib-/Lesepfade gehen über PostgREST; RLS erzwingt `auth.uid()` |
| Client-IDs nie vertrauen | ✅ | `user_id` wird vom Client mitgesendet, aber jede Tabelle prüft `auth.uid() = user_id` per `with check`/`using` |
| Client-Rollen/Pläne nie vertrauen | ✅ | `profiles`-Update erlaubt Plan/Role nicht zu ändern (RLS `with check` + jetzt zusätzlich Spalten-Revoke, Migration 0007) |
| Client-Preise/-Status | ✅ | Keine Preislogik im Client; Plan-Limits in DB-Trigger (`enforce_session_limits`, `enforce_journal_limit`) |
| Fail closed | ✅ | Kein INSERT/DELETE-Policy auf `profiles` (nur Signup-Trigger); Fehler werfen statt stillschweigend freizugeben |
| Explizite Zugriffsregeln je Endpunkt | ✅ | Jede Tabelle hat benannte Policies; RPCs `delete_own_account`, `admin_update_profile` prüfen serverseitig |

## 2. Authentifizierung
| Prüfung | Status | Befund |
|---|---|---|
| Bewährter Provider | ✅ | Supabase Auth (GoTrue) — kein eigenes Passwort-Hashing, keine Klartextpasswörter, keine Logs von Passwörtern |
| Passwort-Hashing | ✅ | Serverseitig bcrypt mit Pepper durch Supabase; Hashes nie über APIs ausgegeben |
| Session/Tokens | ✅ | Supabase JWT (Access 1h, Refresh). Tokens in `localStorage` (Supabase-Standard) — XSS-Exposition dokumentiert |
| Session-Revocation | ⚠️ | `signOut` revoked lokal; serverseitige sofortige Revocation aller Sessions nur über Admin-API — vor Launch Supabase-Einstellungen prüfen |
| Passwort-Reset | ✅ | `resetPasswordForEmail` mit `redirectTo`; Tokens single-use + Ablauf durch Supabase; generische Antwort (keine E-Mail-Enumeration durch Provider-Standard) |
| Rate-Limits Login/Reset | ⚠️ | Von Supabase Auth vorbelegt (IP-basiert); eigene Anpassung über Supabase-Dashboard. App-Level nicht möglich (kein Server) |
| 2FA/MFA | ⚠️ | Nicht aktiviert. Supabase unterstützt TOTP — vor Launch für Admins verpflichtend einschalten |
| Admin-Stärkere Auth | 🔲 | MFA für Admin-Rolle + separate Admin-Anmeldung fehlen noch (siehe Abschnitt 28) |

## 3. Autorisierung / IDOR / BOLA
| Prüfung | Status | Befund |
|---|---|---|
| User A ≠ User B (lesen/ändern/löschen) | ✅ | `sessions`, `journal_entries`, `challenges`: alle Policies `auth.uid() = user_id` (Select/Update/Delete mit `using` UND `with check`) |
| Fremde Journale/Challenges/Sessions | ✅ | RLS blockiert; Admin-Sonderfall nur über `is_admin()` (security definer, liest echte DB-Rolle) |
| Fremde Profile/Pläne | ✅ | `profiles_select_own`; Admin liest alle nur mit echter Admin-Rolle |
| Test: `GET profiles/OTHER_USER_ID` | ✅ | Policy filtert → leeres Ergebnis bzw. 0 Zeilen, kein 403-Leak |
| Admin-Endpoints | ✅ | `/admin`-Route + RLS `profiles_update_admin` + neuer RPC `admin_update_profile` prüfen `is_admin()` dreifach (Route, Policy, Funktion) |
| Subscription-Daten anderer | ✅ | Liegt in `profiles`-Zeile — durch Select-Policy geschützt |

## 4. Rollensicherheit
| Prüfung | Status | Befund |
|---|---|---|
| Rollen serverseitig | ✅ | `role`-Spalte in `profiles`; Setzen nur über Signup-Trigger (`user`) oder Admin-RPC |
| Rolle nicht selbst änderbar | ✅ | RLS `with check` + Spalten-Revoke (0007) — doppelt abgesichert |
| JWT-Claims nie vertraut | ✅ | `is_admin()` liest die DB, nicht das JWT |
| Admin-Aktionen auditiert | ✅ | **Neu:** `admin_audit_log` + `admin_update_profile()` (Akteur, Ziel, alte/neue Werte) |
| Letzter Admin geschützt | ✅ | **Neu:** Demote des letzten Admins wird abgelehnt |
| Banned/deleted → auth | ✅ | Löschung kaskadiert alle Zeilen; gelöschte User haben keine Session mehr |

## 5–6. API & Input-Validierung
| Prüfung | Status | Befund |
|---|---|---|
| Keine Debug-/Test-Endpoints | ✅ | Keine eigenen Routen; einziger „Test"-Pfad ist der Entwickler-Flag `UNLOCK_ALL_FOR_TESTING` (nur UI) + Migration 0005 (DB) — vor Launch revertieren (in COMPLIANCE.md dokumentiert) |
| Methoden/Content-Type | ✅ | PostgREST erlaubt nur definierte Methoden; JSON mit Schema-Zwang |
| String-Längen/Array-Größen | ✅ | **Neu (0007):** Check-Constraints — `display_name` ≤ 60, `sessions.name` ≤ 120, `trades` ≤ 500 Elemente, `notes` ≤ 5000, `tags` ≤ 12 × 60, `setup` ≤ 120, `emotion` ≤ 40, `challenges.name` ≤ 120 |
| System-Spalten | ✅ | **Neu (0007):** `id`, `user_id`, `created_at`, `updated_at`, `plan`, `role`, `plan_expires_at` per Spalten-Revoke nicht aktualisierbar |
| Request-Body-Limit | ⚠️ | Durch Supabase-Gateway (Standardgrenzen); keine App-Einstellung nötig |
| Stack-Traces an User | ✅ | `error.message` von PostgREST ist kuratiert; keine internen Pfade/Queries |

## 7–8. SQL / Supabase-Policies
| Prüfung | Status | Befund |
|---|---|---|
| Parameterisierte Queries | ✅ | Kein String-SQL im Client (Supabase-JS), kein Servercode außer SQL-Migrations |
| RLS überall aktiv | ✅ | Alle 5 Tabellen: `enable row level security`; `plan_markets`/`plan_limits` read-only `using (true)` (bewusst öffentliche Referenzdaten) |
| Service-Role im Frontend | ✅ | Nicht vorhanden — nur Anon-Key (dokumentiert in `.env.example`) |
| Plan-Limits serverseitig | ✅ | Trigger zählen Sessions/Journal-Einträge, prüfen Marktzugang und abgelaufene Pläne; **neu:** `SELECT … FOR UPDATE` auf der Profilzeile schließt die Race-Condition bei parallelen Inserts |
| Admin-Privilegien least-privilege | ✅ | **Neu:** Trigger-Helfer (`enforce_*`, `touch_updated_at`, `is_admin`) nicht mehr client-callable; Execute nur für `authenticated` wo nötig |
| DB nicht öffentlich | ✅ | Supabase verwaltet Zugang; nur API/RLS als Angriffsfläche |

## 9. API-Keys & Secrets
| Prüfung | Status | Befund |
|---|---|---|
| `.env.local` im Git | ✅ | Ignoriert (`.gitignore`); kein Git-Repo vorhanden |
| VITE_-Keys im Bundle | ✅ | Nur Anon-Key (öffentlich per Design) — kein Secret im Bundle |
| Secrets in Quellcode | ✅ | Keine gefunden (Scan: key/token/secret/private) |
| Env-Dateien nicht öffentlich | ✅ | Statischer Host liefert nur `public/` aus |

## 10–11. CORS / CSRF
| Prüfung | Status | Befund |
|---|---|---|
| CORS Supabase | ⚠️ | Projekt-Einstellung im Dashboard: Site-URL + Redirect-URLs auf die eigene Domain beschränken; **vor Launch prüfen** |
| CSRF | ✅ | Kein Cookie-Auth: Supabase nutzt Bearer-Tokens in `localStorage`/Memory — CSRF per Definition nicht anwendbar |

## 12. XSS
| Prüfung | Status | Befund |
|---|---|---|
| Nutzerinhalte gerendert | ✅ | React escaped standardmäßig; `dangerouslySetInnerHTML` nirgends verwendet |
| Test `alert(1)`-Payloads | ✅ | In Journal-Notes/Tags, Sessions-Namen, Display-Namen: werden als Text gerendert |
| CSP | ✅ | **Neu:** `public/_headers` (Netlify/CF Pages) + `vercel.json` mit strikter CSP (nur `'self'` + Supabase-`connect-src`; kein `unsafe-inline` für Scripts; `frame-ancestors 'none'`) |
| Sonstige Header | ✅ | **Neu:** `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`, HSTS |

## 13–15. SSRF / Uploads / Path Traversal
| Prüfung | Status | Befund |
|---|---|---|
| SSRF | ✅ | Kein serverseitiger URL-Fetch; einzige Fetches: eigene statische JSONs (`BASE_URL`) + Supabase |
| Uploads | ✅ | Keine Upload-Funktion vorhanden |
| Path Traversal | ✅ | Keine Dateipfad-Konstruktion aus User-Input; `scripts/fetch-data.mjs` nutzt nur feste Symbol-IDs aus `instruments.ts` |

## 16–17. Code-Ausführung / Backtest-Missbrauch
| Prüfung | Status | Befund |
|---|---|---|
| Nutzer-Code-Ausführung | ✅ N/A | Es wird kein Nutzer-Code ausgeführt (kein eval/exec/Function; Backtests sind Client-Simulationen). Sollten je Strategieskripte laufen → Sandbox-Design erforderlich (siehe Checkliste 38), aktuell nicht zutreffend |
| Backtest-Limits | ✅ | Session- und Journal-Caps serverseitig (Trigger); Marktzugang pro Plan; Race-fest gemacht |
| Konkurrente Jobs | ✅ N/A | Keine Hintergrundjobs/Queues vorhanden |

## 18–19. Rate-Limiting / DoS
| Prüfung | Status | Befund |
|---|---|---|
| Auth-Rate-Limits | ⚠️ | Supabase-Standard (Login/OTP per IP); Dashboard-Konfiguration dokumentieren |
| API-Rate-Limits | ⚠️ | PostgREST/Edge-Gateway-Grenzen; für Paid-Start: Cloudflare/Gateway davor empfehlenswert |
| Input-Größen | ✅ | Check-Constraints (0007) begrenzen Zeilen; Request-Größen durch Gateway |

## 20–22. Webhooks / Zahlungen / Race Conditions
| Prüfung | Status | Befund |
|---|---|---|
| Zahlungen/Webhooks | ✅ N/A | Noch keine Implementierung. Bei Einführung: Stripe-Signatur-Verifikation, Event-ID-Dedupe, Plan-Update ausschließlich serverseitig (Webhook → `admin_update_profile`-Muster) |
| Plan-Wechsel nicht im Client | ✅ | `UpgradePage` schreibt nichts; `plan`/`role`-Spalten sind client-schreibgeschützt |
| Race-Conditions | ✅ | Counting-Limits per Profilzeilen-Lock serialisiert |

## 23. Business-Logik
| Prüfung | Status | Befund |
|---|---|---|
| Free-Limits nicht bypassbar | ✅ | DB-Trigger zählen unabhängig vom Client-Zustand |
| Abgelaufener Plan | ✅ | `plan_expires_at < now()` → fällt auf `free` (Client UND DB identisch, doppelt geprüft) |
| Statistiken manipulieren | ✅ N/A | Statistiken werden im Client aus eigenen Daten berechnet; Server speichert nur Rohdaten (kein gemeinsames Rangsystem) |
| Deleted-User-Zugriff | ✅ | Cascade-Löschung; Token nach Löschung ungültig |

## 24. JWT/Tokens
| Prüfung | Status | Befund |
|---|---|---|
| Signatur/Expiry/Issuer | ✅ | Von Supabase Auth (JWT signiert, exp geprüft, Algorithmus erzwungen) |
| Client-Claims | ✅ | Rollen kommen aus der DB, nie aus dem JWT |
| Refresh-Tokens | ✅ | Supabase-Standard mit Rotation |
| Token-Exposition | ⚠️ | `persistSession: true` → Token in `localStorage`; gegen XSS gehärtet durch CSP. Alternativ `persistSession: false` + Memory-Tokens bei höherem Bedarf — Trade-off mit UX (Page-Reload) dokumentiert |

## 25–27. Header / Errors / Logging
| Prüfung | Status | Befund |
|---|---|---|
| Security-Header | ✅ | Siehe Abschnitt 12 (neu ausgerollt) |
| Fehler nach außen | ✅ | Kuratierte Fehlermeldungen; `console.error` nur Entwicklungs-Konsole |
| Logging | ⚠️ | Supabase-Logs vorhanden (Auth/Postgres); App-Logging (Login-Fehlschläge, Admin-Aktionen) über `admin_audit_log` für privilegierte Aktionen abgedeckt. Alerting/Retention im Dashboard konfigurieren |

## 28. Admin-Panel
| Prüfung | Status | Befund |
|---|---|---|
| Route geschützt | ✅ | `RequireAdmin` (Frontend) **plus** RLS/RPC-Serverprüfung — Route allein schützt nichts, aber Server prüft doppelt |
| MFA für Admins | 🔲 | Vor Launch aktivieren (Supabase TOTP + Dashboard-Einstellung) |
| Audit | ✅ | **Neu:** `admin_audit_log` (wer, wen, was, wann) |
| Selbst-Demote | ✅ | UI gesperrt + Server lehnt Demote des letzten Admins ab |
| Hardcoded Credentials | ✅ | Keine |

## 29–33. Drittanbieter / Deployment / Deps / CI / Backup
| Prüfung | Status | Befund |
|---|---|---|
| Supabase | ⚠️ | CORS/Redirect-URLs + Auth-Konfiguration im Dashboard finalisieren |
| Marktdaten | ✅ | Kein Laufzeit-Drittanbieter; statische Snapshots. Label in der Sidebar korrigiert („Dukascopy snapshot data“ statt „Live“) |
| Abhängigkeiten | ⚠️ | `npm audit` regelmäßig; Dependabot aktivieren (bei Git-Init); Lockfile vorhanden |
| CI/CD | 🔲 | Kein Git-Repo/CI vorhanden — vor Launch anlegen; Secrets nie in CI-Logs |
| Backups | ⚠️ | Supabase PITR/Autobackups aktivieren; Restore-Test dokumentieren |
| Secrets getrennt | ✅ | `.env.*.local` pro Umgebung; `.env.example` ohne echte Werte |

## 34. Frontend ↔ Backend
| Prüfung | Status | Befund |
|---|---|---|
| Client manipulierbar | ✅ akzeptiert | localStorage-Manipulation (z.&nbsp;B. `UNLOCK_ALL_FOR_TESTING`) beeinflusst nur die UI; serverseitige Limits (Trigger, RLS, Spalten-Revokes) gelten unabhängig |
| Alles Sicherheitsrelevante serverseitig | ✅ | Entitlement-Attack-Vektoren: `plan`/`role`-Spalten client-schreibgeschützt, Limits in Triggers, Admin via definer-RPC |

## 35–37. Testing / Scans / Pentest
| Prüfung | Status | Befund |
|---|---|---|
| Automatisierte Sicherheitstests | 🔲 | Kein Test-Framework im Projekt (bewusst keine neuen Dependencies). SQL-Verifikationsliste in `0007_security_hardening.sql` manuell ausführbar (7 Schritte, Rollen-getrennt) |
| Scans | 🔲 | Vor Launch: `npm audit`, SAST (z.&nbsp;B. oxlint läuft bereits als `npm run lint`), Secret-Scan, DAST gegen Staging |
| Pentest | 🔲 | Vor Aufnahme echter Nutzerdaten/Zahlungen unabhängige Prüfung |

## 38. Backtesting-Code-Ausführung
N/A — es wird kein Nutzer-Code ausgeführt. Bei zukünftiger Strategie-Engine: separater Sandbox-Dienst (Container, CPU/RAM/Zeit-Limits, Netzwerk-Off, kein DB-Zugriff) — dies ist der einzig sichere Weg.

## 39–40. Architektur & Gate
Kernaussage: „NEVER put sensitive logic exclusively in the frontend“ ist für dieses Projekt
architektonisch erfüllt — es gibt kein eigenes Backend, die Datenebene (RLS + Trigger + definer-RPCs)
ist die einzige Vertrauensgrenze. Die in dieser Session umgesetzten Fixes schließen die
verbleibenden Lücken (siehe unten).

---

## Zusammenfassung der umgesetzten Fixes
1. **`supabase/migrations/0007_security_hardening.sql`** (neu):
   - Check-Constraints gegen oversized Zeilen (DoS/Storage-Schutz)
   - Spalten-Level-Revokes: `plan`, `role`, `plan_expires_at`, `id`, `user_id`, Timestamps client-schreibgeschützt
   - Race-feste Plan-Limits (`FOR UPDATE` auf Profilzeile)
   - `admin_audit_log` + `admin_update_profile()` RPC (Admin-Prüfung, Audit, Last-Admin-Schutz)
   - `delete_own_account` auditiert; Trigger-Helfer nicht mehr client-callable
2. **`src/pages/AdminPage.tsx`** → nutzt `admin_update_profile` statt direktem Table-Update.
3. **`public/_headers` + `vercel.json`** → CSP + Security-Header für alle gängigen Static-Hosts.
4. **`src/components/Layout/Sidebar.tsx`** → ehrliches Datenlabel („Dukascopy snapshot data“).
5. **`supabase/schema.sql`** → wieder vollständiger Spiegel aller 7 Migrationen.

## Verbleibende Aufgaben vor Launch (extern/konfigurativ)
- MFA für Admins aktivieren; Auth-Konfiguration (Sitzungsdauer, E-Mail-Bestätigung) finalisieren
- Supabase CORS/Redirect-URLs auf Live-Domain einschränken
- `UNLOCK_ALL_FOR_TESTING` + Migration 0005 revertieren
- `npm audit`, SAST/DAST, Secret-Scan, Pentest
- Backups/PITR, Monitoring/Alerting
- Git-Repo + Branch-Protection + Dependabot einrichten
