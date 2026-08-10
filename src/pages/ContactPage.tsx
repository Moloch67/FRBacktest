import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { contactEmail, operatorAddress, operatorName, appName } from './legal/legalInfo'
import usePageMeta from '../hooks/usePageMeta'
import Breadcrumbs from '../components/Layout/Breadcrumbs'
import Icon from '../components/ui/Icon'

export default function ContactPage() {
  usePageMeta({
    title: `Contact — ${appName}`,
    description: `Questions about ${appName}? Write to us — we usually reply within 24 hours.`,
    path: '/contact',
  })

  const navigate = useNavigate()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [subject, setSubject] = useState('')
  const [message, setMessage] = useState('')
  const [honeypot, setHoneypot] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [sending, setSending] = useState(false)

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    if (honeypot) return
    setError(null)
    setSending(true)
    const { error: insertError } = await supabase.from('contact_messages').insert({
      name: name.trim(),
      email: email.trim(),
      subject: subject.trim(),
      message: message.trim(),
    })
    setSending(false)
    if (insertError) {
      setError('The message could not be sent. Please try again later.')
      return
    }
    navigate('/contact/thank-you')
  }

  const directionsUrl = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(operatorAddress)}`

  return (
    <div className="legal-page">
      <div className="legal-wrap">
        <Breadcrumbs items={[{ label: 'Contact' }]} />
        <header className="legal-head">
          <Link className="legal-back" to="/">
            ← Back
          </Link>
          <p className="legal-kicker">{appName} · Contact</p>
          <h1 className="legal-title">Write to us</h1>
        </header>

        <div className="contact-grid">
          <div className="contact-info">
            <div className="contact-promise">
              <Icon name="sparkles" size={15} />
              <div>
                <strong>Response-time promise</strong>
                <p>
                  We usually reply within <strong>24 hours</strong> on business days —
                  often much faster.
                </p>
              </div>
            </div>

            <div className="contact-block">
              <h2>Directly by email</h2>
              <p>
                <a href={`mailto:${contactEmail}`}>{contactEmail}</a>
              </p>
            </div>

            <div className="contact-block">
              <h2>Address</h2>
              <p>
                {operatorName}
                <br />
                {operatorAddress}
              </p>
              <a className="contact-map-link" href={directionsUrl} target="_blank" rel="noopener noreferrer">
                <Icon name="flag" size={13} />
                Open route &amp; map (Google Maps)
              </a>
            </div>
          </div>

          <form className="contact-form" onSubmit={onSubmit}>
            <label className="contact-field">
              <span>Name *</span>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your name"
              />
            </label>
            <label className="contact-field">
              <span>Email *</span>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
              />
            </label>
            <label className="contact-field">
              <span>Subject</span>
              <input
                type="text"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="What is this about?"
              />
            </label>
            <label className="contact-field">
              <span>Message *</span>
              <textarea
                required
                rows={6}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Your message …"
              />
            </label>

            {/* Honeypot: hidden from humans, bots fill it and get silently dropped. */}
            <div className="contact-hp" aria-hidden="true">
              <label htmlFor="hp-website">Website</label>
              <input
                id="hp-website"
                type="text"
                value={honeypot}
                onChange={(e) => setHoneypot(e.target.value)}
                tabIndex={-1}
                autoComplete="off"
              />
            </div>

            {error && (
              <p className="contact-error" role="alert">
                {error}
              </p>
            )}

            <button className="lp-btn solid full" type="submit" disabled={sending}>
              {sending ? 'Sending …' : 'Send message'}
            </button>
          </form>
        </div>
      </div>
    </div>
  )
}
