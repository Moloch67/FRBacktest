import { Link } from 'react-router-dom'
import { useConsentStore } from '../store/consentStore'

export default function CookieBanner() {
  const decisionMade = useConsentStore((s) => s.consent.decisionMade)
  const acceptAll = useConsentStore((s) => s.acceptAll)
  const acceptNecessary = useConsentStore((s) => s.acceptNecessary)

  if (decisionMade) return null

  return (
    <div className="cookie-banner" role="dialog" aria-label="Cookie consent">
      <div className="cookie-banner-text">
        <strong>Your privacy</strong>
        <span>
          FRBacktest only stores necessary data in your browser unless you choose
          otherwise. Only with your consent do we use{' '}
          <strong>Google Analytics</strong> (anonymized) to measure visitor
          numbers. Details in our{' '}
          <Link to="/cookies">Cookie Policy</Link> and{' '}
          <Link to="/privacy">Privacy Policy</Link>.
        </span>
      </div>
      <div className="cookie-banner-actions">
        <Link className="btn-secondary" to="/cookies">
          Details &amp; settings
        </Link>
        <button className="btn-secondary" onClick={acceptNecessary}>
          Necessary only
        </button>
        <button className="btn-primary" onClick={acceptAll}>
          Accept all
        </button>
      </div>
    </div>
  )
}
