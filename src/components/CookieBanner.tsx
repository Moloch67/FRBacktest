import { Link } from 'react-router-dom'
import { useConsentStore } from '../store/consentStore'

export default function CookieBanner() {
  const decisionMade = useConsentStore((s) => s.consent.decisionMade)
  const acceptAll = useConsentStore((s) => s.acceptAll)
  const acceptNecessary = useConsentStore((s) => s.acceptNecessary)

  if (decisionMade) return null

  return (
    <div className="cookie-banner" role="dialog" aria-label="Cookie-Einwilligung">
      <div className="cookie-banner-text">
        <strong>Ihre Privatsphäre</strong>
        <span>
          FRBacktest speichert nur notwendige Daten in Ihrem Browser, solange Sie
          nichts anderes wählen. Nur mit Ihrer Einwilligung setzen wir{' '}
          <strong>Google Analytics</strong> (anonymisiert) zur Auswertung der
          Besucherzahlen ein. Details in der{' '}
          <Link to="/cookies">Cookie-Richtlinie</Link> und{' '}
          <Link to="/datenschutz">Datenschutzerklärung</Link>.
        </span>
      </div>
      <div className="cookie-banner-actions">
        <Link className="btn-secondary" to="/cookies">
          Details &amp; Einstellungen
        </Link>
        <button className="btn-secondary" onClick={acceptNecessary}>
          Nur notwendige
        </button>
        <button className="btn-primary" onClick={acceptAll}>
          Alle akzeptieren
        </button>
      </div>
    </div>
  )
}
