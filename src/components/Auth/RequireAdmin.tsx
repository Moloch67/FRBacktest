import { Navigate, Outlet } from 'react-router-dom'
import { useAuthStore } from '../../store/authStore'
import { AuthLoading } from './RequireAuth'

/**
 * Admins only. This hides the UI; the data itself is protected by the
 * is_admin() row-level-security policies, which is what actually matters.
 */
export default function RequireAdmin() {
  const { session, profile, loading } = useAuthStore()

  if (loading) return <AuthLoading />
  if (!session) return <Navigate to="/login" replace />
  if (profile?.role !== 'admin') return <Navigate to="/dashboard" replace />

  return <Outlet />
}
