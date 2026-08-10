import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import usePageMeta from '../../hooks/usePageMeta'

interface Props {
  title: string
  description?: string
  children: ReactNode
}

/** Shared shell for the German legal pages (public, no auth required). */
export default function LegalLayout({ title, description, children }: Props) {
  usePageMeta({
    title: `${title} — FRBacktest`,
    description: description ?? `${title} der FRBacktest-Plattform.`,
    path: window.location.pathname,
  })

  return (
    <div className="legal-page" id="main-content" tabIndex={-1}>
      <div className="legal-wrap">
        <header className="legal-head">
          <Link className="legal-back" to="/">
            ← Back
          </Link>
          <p className="legal-kicker">FRBacktest · Legal</p>
          <h1 className="legal-title">{title}</h1>
        </header>
        <div className="legal-body">{children}</div>
      </div>
    </div>
  )
}
