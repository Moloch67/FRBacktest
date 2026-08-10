# Legal & Compliance Checklist — Stand: 09. August 2026

Status-Legende: ✅ im Code umgesetzt · ⚠️ dokumentiert, aber externe Aktion nötig · 🔲 offen

## 1. Rechtliche Grundlagen
| Punkt | Status | Hinweis / Ort |
|---|---|---|
| Impressum | ✅ | `src/pages/legal/ImpressumPage.tsx` (Route `/impressum`) — Platzhalter in `src/pages/legal/legalInfo.ts` **vor Livegang ausfüllen** |
| Datenschutzerklärung | ✅ | `/datenschutz` — DSGVO-konform verfasst, **⚠️ juristisch prüfen lassen** |
| AGB | ✅ | `/agb` — **⚠️ juristisch prüfen lassen** |
| Cookie-Richtlinie + Einstellungen | ✅ | `/cookies` mit Consent-Speicher `frb:cookie-consent` und Banner-Komponente `src/components/CookieBanner.tsx` |
| Widerrufs- & Stornierungsbelehrung | ✅ | `/widerruf` inkl. Muster-Widerrufsformular |

## 2. Datenschutz
| Punkt | Status | Hinweis / Ort |
|---|---|---|
| Datenminimierung | ✅ | Nur Kontodaten (E-Mail, Anzeigename) + Inhaltsdaten; keine Tracking-Cookies, keine Analytics |
| Auftragsverarbeitung | ⚠️ | Supabase (Hosting/Auth/DB) — DPA mit Supabase abschließen/überprüfen, EU-US-DPF-Zertifizierung verifizieren |
| Datenexport | ✅ | Konto-Seite `/account` → „Export all data (JSON)“ (Art. 20 DSGVO) |
| Konto-Löschung | ✅ | `/account` → „Delete account“; Migration `supabase/migrations/0006_account_delete.sql` (`delete_own_account()`), Tabellen löschen per `ON DELETE CASCADE` |
| Speicherorte dokumentiert | ✅ | localStorage-Keys: `frb:cookie-consent`, `frb:gamification`, `frb:notifications`, `frb:scanner:last`, `sb-…-auth-token` (Supabase) |
| Sicherheit | ✅ | Passwort nur als Hash (Supabase Auth), TLS, Sessions via Supabase Auth |

## 3. Finanzielle Compliance
| Punkt | Status | Hinweis / Ort |
|---|---|---|
| Zahlungen | 🔲 | Noch keine Zahlungen eingebaut (Free-Plan-Gates aktiv, `UNLOCK_ALL_FOR_TESTING=false`). Vor kostenpflichtigen Plänen: Stripe/Steuerberater klären, USt-IdNr. eintragen |
| Buchhaltung | ⚠️ | Steuerberater einbinden, sobald Einnahmen entstehen |
| MwSt/Reverse-Charge | ⚠️ | Abhängig von Leistungsort/Leistungsempfänger — bei Paid-Plans klären (OSS-Verfahren) |

## 4. Technische & Inhalte-Compliance
| Punkt | Status | Hinweis / Ort |
|---|---|---|
| Risiko-Disclaimer | ✅ | Landing-Footer (`lp-legal-note`), Replay-Seite (`risk-note`), AGB § 4/5 |
| Backtesting-Hinweis (hypothetische Ergebnisse) | ✅ | Landing + Replay + AGB § 5 |
| Marktdaten-Lizenz | ⚠️ | App nutzt Dukascopy-Daten (`src/lib/` Dukascopy-Fetcher) — Datenlizenz prüfen; „Live Dukascopy data“-Label im Sidebar |
| Nutzergenerierte Inhalte | ✅ | AGB § 6 (Rechte der Nutzer, Sperrung möglich) |
| Fehlertoleranz/Qualität | ✅ | Build-Checks (`tsc -b && vite build`), Test-Smoke über `npm.cmd run dev` |
| Admin-Bereich für Moderation | ✅ | `/admin` (`RequireAdmin`) |

## 5. Marketing & Nutzererfahrung
| Punkt | Status | Hinweis / Ort |
|---|---|---|
| Transparente Preisgestaltung | ✅ | Landing-Pricing zeigt alle Pläne; Hinweis „Paid plans aren't purchasable yet“ |
| Kontaktmöglichkeit | ⚠️ | Platzhalter-E-Mail in `legalInfo.ts` ersetzen |

## 6. Betrieb & Notfall
| Punkt | Status | Hinweis / Ort |
|---|---|---|
| Datenschutzvorfall-Plan | 🔲 | Datenschutzbeauftragten/Aufsichtsbehörde-Benachrichtigungsplan dokumentieren |
| 2FA | 🔲 | Supabase bietet TOTP — vor Livegang aktivieren oder in App dokumentieren |
| Backup-Strategie | ⚠️ | Supabase PITR/Autobackups konfigurieren |
| Monitoring | ⚠️ | Supabase-Uptime-/Logging-Einstellungen prüfen |

## Nächste Schritte (vor Launch)
1. Platzhalter in `src/pages/legal/legalInfo.ts` ausfüllen (Name, Adresse, E-Mail, USt-IdNr.).
2. Rechtliche Texte von einem Anwalt prüfen lassen.
3. `UNLOCK_ALL_FOR_TESTING` ist in `src/store/authStore.ts` bereits `false`. Vor Launch: in Supabase prüfen, ob Migration `0005` je angewendet wurde — falls ja, den Revert-Block aus der Datei im SQL Editor ausführen.
4. Supabase: Migration 0006 einspielen, RLS prüfen, DPA bestätigen, 2FA aktivieren.
5. Dukascopy-Datenlizenz prüfen.
