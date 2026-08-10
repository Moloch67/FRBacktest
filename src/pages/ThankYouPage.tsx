import { Link } from 'react-router-dom'
import { appName } from './legal/legalInfo'
import usePageMeta from '../hooks/usePageMeta'
import Breadcrumbs from '../components/Layout/Breadcrumbs'
import Icon from '../components/ui/Icon'

export default function ThankYouPage() {
  usePageMeta({
    title: `Thank you — ${appName}`,
    description: 'Your message has been received. We usually reply within 24 hours.',
    path: '/contact/thank-you',
  })

  return (
    <div className="legal-page">
      <div className="legal-wrap">
        <Breadcrumbs items={[{ label: 'Contact', to: '/contact' }, { label: 'Thank you' }]} />
        <div className="thankyou">
          <span className="thankyou-icon">
            <Icon name="check" size={26} />
          </span>
          <p className="legal-kicker">{appName} · Contact</p>
          <h1 className="legal-title">Thank you for your message</h1>
          <p>
            Your enquiry has been received. We usually reply{' '}
            <strong>within 24 hours</strong> on business days.
          </p>
          <div className="notfound-actions">
            <Link className="lp-btn solid" to="/">
              Back to homepage
            </Link>
            <Link className="lp-btn ghost" to="/signup">
              Start free now
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}
