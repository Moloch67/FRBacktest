import LegalLayout from './LegalLayout'
import { useConsentStore, CONSENT_KEY } from '../../store/consentStore'
import { appName, contactEmail, updatedAt } from './legalInfo'
import usePageMeta from '../../hooks/usePageMeta'

const STORAGE_TABLE = [
  {
    key: 'sb-…-auth-token',
    purpose: 'Sitzungstoken von Supabase Auth',
    cat: 'Notwendig',
  },
  {
    key: CONSENT_KEY,
    purpose: 'Speicherung der Cookie-Einwilligung',
    cat: 'Notwendig',
  },
  {
    key: 'frb:gamification',
    purpose: 'Spielstand: XP, Serien, aktive Tage (Heatmap)',
    cat: 'Notwendig (App-Funktion)',
  },
  {
    key: 'frb:notifications',
    purpose: 'Benachrichtigungen innerhalb der App',
    cat: 'Notwendig (App-Funktion)',
  },
  {
    key: 'frb:scanner:last',
    purpose: 'Zuletzt gewählte Scanner-Symbols',
    cat: 'Notwendig (App-Funktion)',
  },
  {
    key: '_ga, _ga_…, gtag.js',
    purpose: 'Google Analytics 4 (anonymisiert, IP-Masking) — nur nach Einwilligung',
    cat: 'Optional (Analyse)',
  },
]

export default function CookiePolicyPage() {
  const consent = useConsentStore((s) => s.consent)
  const revoke = useConsentStore((s) => s.revoke)
  const acceptAll = useConsentStore((s) => s.acceptAll)
  const acceptNecessary = useConsentStore((s) => s.acceptNecessary)

  usePageMeta({
    title: 'Cookie-Richtlinie — FRBacktest',
    description: 'Welche Daten FRBacktest in Ihrem Browser speichert und wie Sie Ihre Einwilligung verwalten.',
    path: '/cookies',
  })

  return (
    <LegalLayout title="Cookie-Richtlinie & lokale Speicherung">
      <section className="legal-section">
        <h2>1. Was wir verwenden</h2>
        <p>
          {appName} verwendet keine Werbecookies und kein Cross-Site-Tracking. Die Anwendung
          speichert <strong>notwendige Daten im localStorage</strong> Ihres Browsers (siehe
          Tabelle) und setzt ausschließlich nach Ihrer Einwilligung{' '}
          <strong>Google Analytics 4</strong> mit aktivierter IP-Anonymisierung ein, um
          Besucherzahlen und Nutzung auszuwerten. Daten, die von Drittanbietern stammen, werden
          nur mit Ihrer Zustimmung geladen.
        </p>
      </section>

      <section className="legal-section">
        <h2>2. Im Einzelnen gespeicherte Daten</h2>
        <table className="legal-table">
          <thead>
            <tr>
              <th>Speicherort</th>
              <th>Inhalt / Zweck</th>
              <th>Kategorie</th>
            </tr>
          </thead>
          <tbody>
            {STORAGE_TABLE.map((row) => (
              <tr key={row.key}>
                <td>
                  <code>{row.key}</code>
                </td>
                <td>{row.purpose}</td>
                <td>{row.cat}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p>
          Inhaltsdaten (Journale, Sessions, Challenges) werden mit Ihrer E-Mail-Adresse verknüpft
          auf den Servern unseres Hosting-Anbieters gespeichert — siehe{' '}
          <a href="/datenschutz">Datenschutzerklärung</a>, Abschnitt 3 und 4.
        </p>
      </section>

      <section className="legal-section">
        <h2>3. Ihre Einwilligung</h2>
        <p>
          Notwendige Speicherung benötigt keine Einwilligung (§ 25 Abs. 2 TDDDG).{' '}
          <strong>Google Analytics</strong> wird erst geladen, nachdem Sie auf „Alle akzeptieren"
          geklickt haben. Sie können Ihre Auswahl jederzeit ändern oder widerrufen:
        </p>
        <div className="cookie-settings panel">
          <div className="cookie-status-row">
            <div>
              <strong>Notwendige Speicherung</strong>
              <div className="cookie-status-sub">Immer aktiv — keine Tracking- oder Werbefunktionen</div>
            </div>
            <span className="cookie-pill on">Aktiv</span>
          </div>
          <div className="cookie-status-row">
            <div>
              <strong>Google Analytics (anonymisiert)</strong>
              <div className="cookie-status-sub">
                Besucherzahlen &amp; Nutzungsanalyse — nur nach Einwilligung
              </div>
            </div>
            <span className={`cookie-pill ${consent.analytics ? 'on' : ''}`}>
              {consent.analytics ? 'Aktiviert' : 'Deaktiviert'}
            </span>
          </div>
          {consent.decisionMade && (
            <p className="cookie-status-sub">
              Entscheidung vom {consent.savedAt ? new Date(consent.savedAt).toLocaleString('de-DE') : '—'}.
            </p>
          )}
          <div className="cookie-actions">
            <button
              className="btn-primary"
              onClick={() => {
                acceptAll()
                window.location.reload()
              }}
            >
              Alle akzeptieren
            </button>
            <button
              className="btn-secondary"
              onClick={() => {
                acceptNecessary()
                window.location.reload()
              }}
            >
              Nur notwendige akzeptieren
            </button>
            <button className="btn-secondary" onClick={() => revoke()}>
              Einwilligung widerrufen (Banner erneut anzeigen)
            </button>
          </div>
        </div>
      </section>

      <section className="legal-section">
        <h2>4. Dritte</h2>
        <p>
          <strong>Google Analytics 4</strong> (Google Ireland Limited, Gordon House, Barrow
          Street, Dublin 4, Irland): Auswertung von Besucherzahlen und Nutzungsverhalten mit
          aktivierter IP-Anonymisierung. Es werden keine personenbezogenen Daten wie Name oder
          E-Mail übertragen. Für die Anmeldung setzt die Anwendung außerdem Supabase Auth ein;
          das dabei gesetzte Sitzungs-Token wird lokal gespeichert (siehe Tabelle oben).
        </p>
      </section>

      <p className="legal-warn">
        Stand: {updatedAt}. Fragen: {contactEmail}
      </p>
    </LegalLayout>
  )
}
