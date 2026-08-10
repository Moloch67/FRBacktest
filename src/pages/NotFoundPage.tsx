import { Link } from 'react-router-dom'
import usePageMeta from '../hooks/usePageMeta'

export default function NotFoundPage() {
  usePageMeta({
    title: 'Page not found (404) — FRBacktest',
    description: 'This page does not exist. Back to the FRBacktest homepage.',
    path: '/404',
  })

  return (
    <div className="legal-page">
      <div className="legal-wrap">
        <div className="legal-body notfound">
          <p className="legal-kicker">Error 404</p>
          <h1 className="legal-title">This page does not exist</h1>
          <p>
            The address you requested is invalid or has moved. No harm done — head
            back to the homepage or start testing right away.
          </p>
          <div className="notfound-actions">
            <Link className="lp-btn solid" to="/">
              Back to homepage
            </Link>
            <Link className="lp-btn ghost" to="/signup">
              Start free
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}
