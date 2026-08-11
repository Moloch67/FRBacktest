import LegalLayout from './LegalLayout'
import { useConsentStore, CONSENT_KEY } from '../../store/consentStore'
import { appName, contactEmail, updatedAt } from './legalInfo'
import usePageMeta from '../../hooks/usePageMeta'

const STORAGE_TABLE = [
  {
    key: 'sb-…-auth-token',
    purpose: 'Session token from Supabase Auth',
    cat: 'Necessary',
  },
  {
    key: CONSENT_KEY,
    purpose: 'Stores your cookie consent choice',
    cat: 'Necessary',
  },
  {
    key: 'frb:gamification',
    purpose: 'Progress: XP, streaks, active days (heatmap)',
    cat: 'Necessary (app feature)',
  },
  {
    key: 'frb:notifications',
    purpose: 'In-app notifications',
    cat: 'Necessary (app feature)',
  },
  {
    key: 'frb:scanner:last',
    purpose: 'Most recently selected scanner symbols',
    cat: 'Necessary (app feature)',
  },
  {
    key: '_ga, _ga_…, gtag.js',
    purpose: 'Google Analytics 4 (anonymized, IP masking) — only after consent',
    cat: 'Optional (analytics)',
  },
]

export default function CookiePolicyPage() {
  const consent = useConsentStore((s) => s.consent)
  const revoke = useConsentStore((s) => s.revoke)
  const acceptAll = useConsentStore((s) => s.acceptAll)
  const acceptNecessary = useConsentStore((s) => s.acceptNecessary)

  usePageMeta({
    title: 'Cookie Policy — FRBacktest',
    description: 'What data FRBacktest stores in your browser and how to manage your consent.',
    path: '/cookies',
  })

  return (
    <LegalLayout title="Cookie Policy & Local Storage">
      <section className="legal-section">
        <h2>1. What we use</h2>
        <p>
          {appName} uses no advertising cookies and no cross-site tracking. The application stores{' '}
          <strong>necessary data in your browser&rsquo;s localStorage</strong> (see the table) and
          only uses <strong>Google Analytics 4</strong> with IP anonymization enabled, after your
          consent, to measure visitor numbers and usage. Third-party data is only loaded with your
          consent.
        </p>
      </section>

      <section className="legal-section">
        <h2>2. Data stored in detail</h2>
        <table className="legal-table">
          <thead>
            <tr>
              <th>Storage location</th>
              <th>Content / purpose</th>
              <th>Category</th>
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
          Content data (journals, sessions, challenges) is stored on our hosting provider&rsquo;s
          servers, linked to your email address — see the{' '}
          <a href="/privacy">Privacy Policy</a>, sections 3 and 4.
        </p>
      </section>

      <section className="legal-section">
        <h2>3. Your consent</h2>
        <p>
          Necessary storage does not require consent. <strong>Google Analytics</strong> is only
          loaded after you click &ldquo;Accept all&rdquo;. You can change or withdraw your choice at
          any time:
        </p>
        <div className="cookie-settings panel">
          <div className="cookie-status-row">
            <div>
              <strong>Necessary storage</strong>
              <div className="cookie-status-sub">Always on — no tracking or advertising features</div>
            </div>
            <span className="cookie-pill on">On</span>
          </div>
          <div className="cookie-status-row">
            <div>
              <strong>Google Analytics (anonymized)</strong>
              <div className="cookie-status-sub">
                Visitor numbers &amp; usage analytics — only after consent
              </div>
            </div>
            <span className={`cookie-pill ${consent.analytics ? 'on' : ''}`}>
              {consent.analytics ? 'Enabled' : 'Disabled'}
            </span>
          </div>
          {consent.decisionMade && (
            <p className="cookie-status-sub">
              Decision made on {consent.savedAt ? new Date(consent.savedAt).toLocaleString('en-US') : '—'}.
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
              Accept all
            </button>
            <button
              className="btn-secondary"
              onClick={() => {
                acceptNecessary()
                window.location.reload()
              }}
            >
              Accept necessary only
            </button>
            <button className="btn-secondary" onClick={() => revoke()}>
              Withdraw consent (show banner again)
            </button>
          </div>
        </div>
      </section>

      <section className="legal-section">
        <h2>4. Third parties</h2>
        <p>
          <strong>Google Analytics 4</strong> (Google Ireland Limited, Gordon House, Barrow Street,
          Dublin 4, Ireland): analysis of visitor numbers and usage behavior with IP anonymization
          enabled. No personal data such as name or email is transmitted. For sign-in, the
          application also uses Supabase Auth; the session token it sets is stored locally (see the
          table above).
        </p>
      </section>

      <p className="legal-warn">
        Last updated: {updatedAt}. Questions: {contactEmail}
      </p>
    </LegalLayout>
  )
}
