import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuthStore } from '../store/authStore'
import usePageMeta from '../hooks/usePageMeta'

export default function SignupPage() {
  usePageMeta({
    title: 'Sign up free — FRBacktest',
    description: 'Create a free account and start trading replay, auto-journal, and statistics right away.',
    path: '/signup',
  })

  const navigate = useNavigate()
  const { signUp, error, clearError } = useAuthStore()
  const [displayName, setDisplayName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [needsConfirm, setNeedsConfirm] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (password.length < 8) {
      return
    }
    setBusy(true)
    try {
      await signUp(email, password, displayName)
      // With email confirmation on (the Supabase default) there's no session
      // yet, so tell them to check their inbox. With it off, onAuthStateChange
      // has already signed them in and the guard sends them to the app.
      if (useAuthStore.getState().session) {
        navigate('/dashboard', { replace: true })
      } else {
        setNeedsConfirm(true)
      }
    } catch {
      // error is surfaced from the store
    } finally {
      setBusy(false)
    }
  }

  if (needsConfirm) {
    return (
      <div className="auth-page">
        <div className="auth-card">
          <div className="auth-logo">FRBacktest</div>
          <h1 className="auth-title">Check your email</h1>
          <p className="auth-note">
            We sent a confirmation link to <strong>{email}</strong>. Click it to
            activate your account, then sign in.
          </p>
          <Link className="auth-submit" to="/login" style={{ textAlign: 'center' }}>
            Back to sign in
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="auth-page">
      <form className="auth-card" onSubmit={handleSubmit}>
        <div className="auth-logo">FRBacktest</div>
        <h1 className="auth-title">Create your account</h1>
        <p className="auth-note">Free plan, no card needed.</p>

        {error && <div className="auth-error">{error}</div>}

        <label className="auth-field">
          <span>Name</span>
          <input
            type="text"
            value={displayName}
            autoComplete="name"
            required
            onChange={(e) => {
              clearError()
              setDisplayName(e.target.value)
            }}
          />
        </label>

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
            autoComplete="new-password"
            required
            minLength={8}
            onChange={(e) => {
              clearError()
              setPassword(e.target.value)
            }}
          />
          <small className="auth-hint">At least 8 characters.</small>
        </label>

        <button className="auth-submit" type="submit" disabled={busy}>
          {busy ? 'Creating account…' : 'Create free account'}
        </button>

        <div className="auth-links">
          <span>
            Already have an account? <Link to="/login">Sign in</Link>
          </span>
        </div>
      </form>
    </div>
  )
}
