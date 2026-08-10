import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { SITE_SETTING_KEYS, SITE_SETTING_DEFAULTS, useSiteSettings } from '../lib/siteSettings'
import Icon from '../components/ui/Icon'

/**
 * Secret admin console — /admin-console.
 *
 * Not linked anywhere in the UI on purpose (obscurity only). Real access
 * control is the admin role (RequireAdmin + is_admin() RLS/RPC checks).
 * There is deliberately no client-side key: any VITE_* value ships in the
 * bundle and would only create a false sense of security.
 */

interface AuditRow {
  created_at: string
  actor_email: string
  action: string
  details: Record<string, unknown>
}

export default function AdminConsolePage() {
  const { settings } = useSiteSettings()
  const [edits, setEdits] = useState<Record<string, string>>({})
  const [saving, setSaving] = useState<string | null>(null)
  const [status, setStatus] = useState<Record<string, string>>({})
  const [audit, setAudit] = useState<AuditRow[] | null>(null)
  const [auditError, setAuditError] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    setEdits((prev) => {
      const next = { ...prev }
      for (const { key } of SITE_SETTING_KEYS) {
        if (!(key in next)) next[key] = settings[key] ?? SITE_SETTING_DEFAULTS[key] ?? ''
      }
      return next
    })
  }, [settings])

  async function save(key: string) {
    const value = (edits[key] ?? '').trim()
    setSaving(key)
    setStatus((s) => ({ ...s, [key]: 'Saving…' }))
    const { error } = await supabase.rpc('admin_update_site_settings', {
      p_key: key,
      p_value: value,
    })
    setSaving(null)
    if (error) setStatus((s) => ({ ...s, [key]: `Error: ${error.message}` }))
    else setStatus((s) => ({ ...s, [key]: 'Saved ✓' }))
  }

  async function loadAudit() {
    setAuditError(null)
    setAudit(null)
    const { data, error } = await supabase.rpc('get_audit_log', { p_limit: 100 })
    if (error) setAuditError(error.message)
    else setAudit((data ?? []) as AuditRow[])
  }

  async function copyDiagnostics() {
    const text = [
      'Run `npm run diagnose` in the project and paste `diagnostics-report.json` (or its summary) here,',
      'then I will scan the code and fix any problems instantly.',
      '',
      `Generated at: ${new Date().toLocaleString()}`,
    ].join('\n')
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      setCopied(false)
    }
  }

  return (
    <div className="account-page">
      <div className="page-header">
        <div>
          <p className="page-kicker">Admin</p>
          <h1>Secret console</h1>
        </div>
        <Link className="btn-secondary" to="/admin">
          Open user manager
        </Link>
      </div>

      <section className="panel">
        <div className="panel-head">
          <h2>Site content (landing page)</h2>
        </div>
        <div className="ac-settings">
          {SITE_SETTING_KEYS.map(({ key, label, multiline }) => (
            <div className="ac-setting" key={key}>
              <label htmlFor={`ac-${key}`}>{label}</label>
              {multiline ? (
                <textarea
                  id={`ac-${key}`}
                  rows={3}
                  value={edits[key] ?? ''}
                  onChange={(e) =>
                    setEdits((s) => ({ ...s, [key]: e.target.value }))
                  }
                />
              ) : (
                <input
                  id={`ac-${key}`}
                  value={edits[key] ?? ''}
                  onChange={(e) =>
                    setEdits((s) => ({ ...s, [key]: e.target.value }))
                  }
                />
              )}
              <div className="ac-setting-actions">
                <button
                  className="btn-secondary"
                  disabled={saving === key}
                  onClick={() => void save(key)}
                >
                  {saving === key ? 'Saving…' : 'Save'}
                </button>
                {status[key] && <span className="ac-status">{status[key]}</span>}
              </div>
            </div>
          ))}
        </div>
        <p className="account-hint">
          Changes are live on the landing page immediately (after the page
          reloads its settings) and are recorded in the audit log.
        </p>
      </section>

      <section className="panel">
        <div className="panel-head">
          <h2>Audit log</h2>
          <button className="btn-secondary" onClick={() => void loadAudit()}>
            <Icon name="radar" size={14} /> Load
          </button>
        </div>
        {auditError && <p className="account-error">{auditError}</p>}
        {audit && audit.length === 0 && (
          <p className="account-hint">No privileged actions recorded yet.</p>
        )}
        {audit && audit.length > 0 && (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>When</th>
                  <th>Actor</th>
                  <th>Action</th>
                  <th>Details</th>
                </tr>
              </thead>
              <tbody>
                {audit.map((row, i) => (
                  <tr key={i}>
                    <td className="mono admin-date">
                      {new Date(row.created_at).toLocaleString()}
                    </td>
                    <td>{row.actor_email}</td>
                    <td>{row.action}</td>
                    <td className="ac-details">{JSON.stringify(row.details)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="panel">
        <div className="panel-head">
          <h2>Scan &amp; instant fix</h2>
        </div>
        <p className="account-hint">
          On this machine, run{' '}
          <code>
            cd C:\Users\phill\Downloads\FRBacktest\FRBacktest &amp;&amp; npm run
            diagnose
          </code>{' '}
          — it checks lint, types, dependencies and the codebase for common
          issues and writes <code>diagnostics-report.json</code>. Paste that
          report into the chat; the assistant scans the code and applies fixes
          right away.
        </p>
        <button className="btn-primary" onClick={() => void copyDiagnostics()}>
          <Icon name="check" size={14} />
          {copied ? 'Copied — paste it into the chat' : 'Copy diagnostics instructions'}
        </button>
      </section>
    </div>
  )
}
