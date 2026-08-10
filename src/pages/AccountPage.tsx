import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { useAuthStore } from '../store/authStore'
import { useJournalStore } from '../store/journalStore'
import { useSessionStore } from '../store/sessionStore'
import { useChallengeStore } from '../store/challengeStore'
import { useTradeStore } from '../store/tradeStore'
import { useGamificationStore } from '../store/gamificationStore'
import { useNotificationStore } from '../store/notificationStore'
import { useConsentStore, CONSENT_KEY } from '../store/consentStore'
import { supabase } from '../lib/supabase'
import { PLANS } from '../config/plans'
import Icon from '../components/ui/Icon'

/** Local keys that belong to FRBacktest and are wiped on account deletion. */
const LOCAL_KEYS = [CONSENT_KEY, 'frb:gamification', 'frb:notifications', 'frb:scanner:last']

function downloadJson(data: unknown, filename: string) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}

export default function AccountPage() {
  const profile = useAuthStore((s) => s.profile)
  const signOut = useAuthStore((s) => s.signOut)
  const consent = useConsentStore((s) => s.consent)
  const navigate = useNavigate()

  const [confirmText, setConfirmText] = useState('')
  const [deleting, setDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState<string | null>(null)
  const [deleted, setDeleted] = useState(false)

  function handleExport() {
    const g = useGamificationStore.getState()
    downloadJson(
      {
        exportedAt: new Date().toISOString(),
        generator: 'FRBacktest',
        profile: profile,
        journalEntries: useJournalStore.getState().entries,
        sessions: useSessionStore.getState().sessions,
        challenges: useChallengeStore.getState().challenges,
        trades: useTradeStore.getState().trades,
        gamification: {
          xp: g.xp,
          currentWinStreak: g.currentWinStreak,
          activeDays: g.activeDays,
          replays: g.replays,
          tradesPlaced: g.tradesPlaced,
          tradesClosed: g.tradesClosed,
          wins: g.wins,
          losses: g.losses,
          journalTags: g.journalTags,
          sessionsSaved: g.sessionsSaved,
          challengesStarted: g.challengesStarted,
          challengesPassed: g.challengesPassed,
          challengesFailed: g.challengesFailed,
          scannerRuns: g.scannerRuns,
          portfolioRuns: g.portfolioRuns,
          bestWinStreak: g.bestWinStreak,
          bestStreakDays: g.bestStreakDays,
        },
        notifications: useNotificationStore.getState().notifications,
      },
      `frbacktest-data-${new Date().toISOString().slice(0, 10)}.json`,
    )
  }

  async function handleDelete() {
    setDeleteError(null)
    setDeleting(true)
    try {
      const { error } = await supabase.rpc('delete_own_account')
      if (error) throw error
      setDeleted(true)
      LOCAL_KEYS.forEach((k) => window.localStorage.removeItem(k))
      for (let i = window.localStorage.length - 1; i >= 0; i--) {
        const key = window.localStorage.key(i)
        if (key && key.startsWith('sb-')) window.localStorage.removeItem(key)
      }
      try {
        await signOut()
      } catch {
        // Session is already revoked server-side; local state is cleared below.
      }
      navigate('/', { replace: true })
    } catch (err) {
      setDeleteError(err instanceof Error ? err.message : 'Deletion failed — please try again.')
    } finally {
      setDeleting(false)
    }
  }

  if (!profile) return null

  return (
    <div className="account-page">
      <div className="page-header">
        <div>
          <p className="page-kicker">Account</p>
          <h1>Your account &amp; data</h1>
        </div>
      </div>

      <div className="account-grid">
        <section className="panel">
          <div className="panel-head">
            <h2>Profile</h2>
          </div>
          <dl className="account-list">
            <div>
              <dt>Name</dt>
              <dd>{profile.display_name}</dd>
            </div>
            <div>
              <dt>Email</dt>
              <dd>{profile.email}</dd>
            </div>
            <div>
              <dt>Plan</dt>
              <dd>{PLANS[profile.plan]?.name ?? profile.plan}</dd>
            </div>
            <div>
              <dt>Member since</dt>
              <dd>{new Date(profile.created_at).toLocaleDateString('de-DE')}</dd>
            </div>
          </dl>
        </section>

        <section className="panel">
          <div className="panel-head">
            <h2>Privacy</h2>
          </div>
          <div className="account-section">
            <h3>Cookie consent</h3>
            <p className="account-hint">
              Status: {consent.decisionMade ? 'Entscheidung gespeichert' : 'Keine Entscheidung'}.
              FRBacktest nutzt keine Tracking-Cookies.
            </p>
            <Link className="btn-secondary" to="/cookies">
              Manage cookie settings
            </Link>
          </div>
          <div className="account-section">
            <h3>Legal</h3>
            <div className="account-links">
              <Link to="/impressum">Impressum</Link>
              <Link to="/datenschutz">Datenschutzerklärung</Link>
              <Link to="/agb">AGB</Link>
              <Link to="/widerruf">Widerruf</Link>
            </div>
          </div>
        </section>

        <section className="panel">
          <div className="panel-head">
            <h2>Export</h2>
          </div>
          <p className="account-hint">
            Download everything the app knows about you (profile, journal, sessions, challenges,
            trades, progress and notifications) as a JSON file — required for data portability
            (Art. 20 DSGVO).
          </p>
          <button className="btn-primary" onClick={handleExport}>
            <Icon name="download" size={14} /> Export all data (JSON)
          </button>
        </section>

        <section className="panel danger">
          <div className="panel-head">
            <h2>Delete account</h2>
          </div>
          <p className="account-hint">
            Permanently removes your profile, journal entries, sessions and challenges from the
            server and clears local progress. This cannot be undone — export your data first if
            you might need it later.
          </p>
          {deleted && <p className="account-error">Account deleted. Redirecting…</p>}
          {!deleted && (
            <>
              <label className="account-confirm">
                Type <code>DELETE</code> to confirm:
                <input
                  value={confirmText}
                  onChange={(e) => setConfirmText(e.target.value)}
                  placeholder="DELETE"
                />
              </label>
              <button
                className="btn-danger"
                disabled={confirmText !== 'DELETE' || deleting}
                onClick={() => void handleDelete()}
              >
                {deleting ? 'Deleting…' : 'Delete account permanently'}
              </button>
              {deleteError && <p className="account-error">{deleteError}</p>}
            </>
          )}
        </section>
      </div>
    </div>
  )
}
