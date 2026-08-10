import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { useAuthStore } from '../store/authStore'
import { PLAN_ORDER, PLANS } from '../config/plans'
import type { PlanTier, Profile, UserRole } from '../types/auth'

export default function AdminPage() {
  const me = useAuthStore((s) => s.profile)
  const refreshProfile = useAuthStore((s) => s.refreshProfile)
  const [users, setUsers] = useState<Profile[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [query, setQuery] = useState('')
  const [savingId, setSavingId] = useState<string | null>(null)

  async function load() {
    setLoading(true)
    // RLS lets admins select every row; a normal user would see only their own.
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .order('created_at', { ascending: false })

    if (error) setError(error.message)
    else setUsers((data ?? []) as Profile[])
    setLoading(false)
  }

  useEffect(() => {
    load()
  }, [])

  async function patch(id: string, changes: Partial<Pick<Profile, 'plan' | 'role'>>) {
    setSavingId(id)
    setError(null)
    // Goes through the server-side admin RPC: verified admin, audit-trailed,
    // and protected against demoting the last admin. Direct PostgREST writes
    // to plan/role are revoked (0007_security_hardening.sql).
    const { error } = await supabase.rpc('admin_update_profile', {
      p_user_id: id,
      p_plan: changes.plan ?? null,
      p_role: changes.role ?? null,
    })
    if (error) {
      setError(error.message)
    } else {
      setUsers((prev) => prev.map((u) => (u.id === id ? { ...u, ...changes } : u)))
      // If an admin edited their own row, keep the session's copy in sync.
      if (id === me?.id) await refreshProfile()
    }
    setSavingId(null)
  }

  const visible = users.filter((u) => {
    const q = query.trim().toLowerCase()
    if (!q) return true
    return (
      u.email.toLowerCase().includes(q) ||
      (u.display_name ?? '').toLowerCase().includes(q)
    )
  })

  const counts = PLAN_ORDER.map((p) => ({
    plan: p,
    n: users.filter((u) => u.plan === p).length,
  }))

  return (
    <div className="admin-page">
      <header className="admin-header">
        <h1>Users</h1>
        <div className="admin-counts">
          <span>{users.length} total</span>
          {counts.map(({ plan, n }) => (
            <span key={plan}>
              {n} {PLANS[plan].name.toLowerCase()}
            </span>
          ))}
        </div>
      </header>

      <input
        className="admin-search"
        placeholder="Search by email or name…"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />

      {error && <div className="auth-error">{error}</div>}

      {loading ? (
        <div className="admin-empty">Loading users…</div>
      ) : visible.length === 0 ? (
        <div className="admin-empty">No users match.</div>
      ) : (
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>User</th>
                <th>Plan</th>
                <th>Role</th>
                <th>Joined</th>
              </tr>
            </thead>
            <tbody>
              {visible.map((u) => {
                const isMe = u.id === me?.id
                return (
                  <tr key={u.id} className={savingId === u.id ? 'saving' : ''}>
                    <td>
                      <div className="admin-user-name">
                        {u.display_name ?? '—'}
                        {isMe && <span className="admin-you">you</span>}
                      </div>
                      <div className="admin-user-email">{u.email}</div>
                    </td>
                    <td>
                      <select
                        className="admin-select"
                        value={u.plan}
                        disabled={savingId === u.id}
                        onChange={(e) =>
                          patch(u.id, { plan: e.target.value as PlanTier })
                        }
                      >
                        {PLAN_ORDER.map((p) => (
                          <option key={p} value={p}>
                            {PLANS[p].name}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td>
                      <select
                        className="admin-select"
                        value={u.role}
                        // Don't let an admin demote themselves out of the panel.
                        disabled={savingId === u.id || isMe}
                        onChange={(e) =>
                          patch(u.id, { role: e.target.value as UserRole })
                        }
                      >
                        <option value="user">User</option>
                        <option value="admin">Admin</option>
                      </select>
                    </td>
                    <td className="mono admin-date">
                      {new Date(u.created_at).toLocaleDateString()}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
