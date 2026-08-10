import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import usePageMeta from '../hooks/usePageMeta'

/**
 * Landing page for the emailed reset link. Supabase puts a recovery session in
 * the URL fragment, and the client picks it up via detectSessionInUrl, so by
 * the time this renders updateUser() is authorised.
 */
export default function ResetPasswordPage() {
  usePageMeta({
    title: 'Reset password — FRBacktest',
    description: 'Set a new password for your FRBacktest account.',
    path: '/reset-password',
  })

  const navigate = useNavigate()
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError(null)
    const { error } = await supabase.auth.updateUser({ password })
    setBusy(false)
    if (error) {
      setError(error.message)
      return
    }
    navigate('/dashboard', { replace: true })
  }

  return (
    <div className="auth-page">
      <form className="auth-card" onSubmit={handleSubmit}>
        <div className="auth-logo">FRBacktest</div>
        <h1 className="auth-title">Set a new password</h1>

        {error && <div className="auth-error">{error}</div>}

        <label className="auth-field">
          <span>New password</span>
          <input
            type="password"
            value={password}
            autoComplete="new-password"
            required
            minLength={8}
            onChange={(e) => setPassword(e.target.value)}
          />
          <small className="auth-hint">At least 8 characters.</small>
        </label>

        <button className="auth-submit" type="submit" disabled={busy}>
          {busy ? 'Saving…' : 'Save password'}
        </button>
      </form>
    </div>
  )
}
