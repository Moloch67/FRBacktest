import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuthStore } from '../../store/authStore'

/** Signed-in users only. Anyone else is sent to /login and returned after. */
export default function RequireAuth() {
  const location = useLocation()
  const { session, loading } = useAuthStore()

  if (loading) return <AuthLoading />

  if (!session) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />
  }

  return <Outlet />
}

export function AuthLoading() {
  return (
    <div className="auth-page">
      <div className="auth-loading">Loading…</div>
    </div>
  )
}
