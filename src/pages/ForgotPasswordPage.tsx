import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuthStore } from '../store/authStore'
import usePageMeta from '../hooks/usePageMeta'

export default function ForgotPasswordPage() {
  usePageMeta({
    title: 'Forgot password — FRBacktest',
    description: 'Reset your FRBacktest password via the link in your email.',
    path: '/forgot-password',
  })

  const { resetPassword, error, clearError } = useAuthStore()
  const [email, setEmail] = useState('')
  const [busy, setBusy] = useState(false)
  const [sent, setSent] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setBusy(true)
    try {
      await resetPassword(email)
      setSent(true)
    } catch {
      // error is surfaced from the store
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="auth-page">
      <form className="auth-card" onSubmit={handleSubmit}>
        <div className="auth-logo">FRBacktest</div>
        <h1 className="auth-title">Reset password</h1>

        {sent ? (
          <p className="auth-note">
            If an account exists for <strong>{email}</strong>, a reset link is on
            its way.
          </p>
        ) : (
          <>
            <p className="auth-note">
              We'll email you a link to set a new password.
            </p>

            {error && <div className="auth-error">{error}</div>}

            <label className="auth-field">
              <span>Email</span>
              <input
                type="email"
                value={email}
                autoComplete="email"
                required
                onChange={(e) => {
                  clearError()
                  setEmail(e.target.value)
                }}
              />
            </label>

            <button className="auth-submit" type="submit" disabled={busy}>
              {busy ? 'Sending…' : 'Send reset link'}
            </button>
          </>
        )}

        <div className="auth-links">
          <Link to="/login">Back to sign in</Link>
        </div>
      </form>
    </div>
  )
}
