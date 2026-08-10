import { useState } from 'react'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import { useAuthStore } from '../store/authStore'
import usePageMeta from '../hooks/usePageMeta'

export default function LoginPage() {
  usePageMeta({
    title: 'Sign in — FRBacktest',
    description: 'Sign in to continue your replay sessions, journal, and statistics.',
    path: '/login',
  })

  const navigate = useNavigate()
  const location = useLocation()
  const { signIn, error, clearError } = useAuthStore()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)

  // Where the user was headed before the guard bounced them here.
  const from = (location.state as { from?: string } | null)?.from ?? '/dashboard'

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setBusy(true)
    try {
      await signIn(email, password)
      navigate(from, { replace: true })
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
        <h1 className="auth-title">Sign in</h1>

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

        <label className="auth-field">
          <span>Password</span>
          <input
            type="password"
            value={password}
            autoComplete="current-password"
            required
            onChange={(e) => {
              clearError()
              setPassword(e.target.value)
            }}
          />
        </label>

        <button className="auth-submit" type="submit" disabled={busy}>
          {busy ? 'Signing in…' : 'Sign in'}
        </button>

        <div className="auth-links">
          <Link to="/forgot-password">Forgot password?</Link>
          <span>
            No account? <Link to="/signup">Sign up free</Link>
          </span>
        </div>
      </form>
    </div>
  )
}
