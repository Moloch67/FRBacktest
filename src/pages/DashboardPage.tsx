import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  Area,
  AreaChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { useAuthStore, usePlan } from '../store/authStore'
import { useJournalStore } from '../store/journalStore'
import { useSessionStore } from '../store/sessionStore'
import { useChallengeStore, rulesOf } from '../store/challengeStore'
import { useGamificationStore, useStreak } from '../store/gamificationStore'
import { levelFromXp } from '../utils/gamification'
import { planConfig } from '../config/plans'
import { summarise } from '../utils/journalStats'
import { formatCurrency, formatDate } from '../utils/format'
import OnboardingChecklist from '../components/Progress/OnboardingChecklist'
import Icon from '../components/ui/Icon'

export default function DashboardPage() {
  const navigate = useNavigate()
  const profile = useAuthStore((s) => s.profile)
  const plan = usePlan()

  const entries = useJournalStore((s) => s.entries)
  const loadJournal = useJournalStore((s) => s.load)
  const { sessions, load: loadSessions, open } = useSessionStore()
  const { challenges, active, load: loadChallenges } = useChallengeStore()
  const gamification = useGamificationStore()
  const streak = useStreak()

  useEffect(() => {
    void loadJournal()
    void loadSessions()
    void loadChallenges()
  }, [loadJournal, loadSessions, loadChallenges])

  const stats = useMemo(() => summarise(entries), [entries])
  const level = useMemo(() => levelFromXp(gamification.xp), [gamification.xp])

  // The most recent passed challenge is the platform's certificate moment.
  const passedChallenge = challenges.find((c) => c.status === 'passed') ?? null

  // Cumulative P&L in chronological order -- entries arrive newest-first.
  const equity = useMemo(() => {
    let running = 0
    return [...entries]
      .sort((a, b) => a.entry_time - b.entry_time)
      .map((e, i) => {
        running += e.pnl ?? 0
        return { i: i + 1, pnl: running, date: formatDate(e.entry_time) }
      })
  }, [entries])

  const firstName = profile?.display_name?.split(' ')[0] ?? 'there'
  const [copied, setCopied] = useState(false)

  return (
    <div className="dashboard">
      <header className="dash-head">
        <div>
          <h1>Welcome back, {firstName}</h1>
          <p>
            {planConfig(plan).name} plan
            {entries.length > 0 && <> · {entries.length} trades journalled</>}
          </p>
        </div>
        <button className="btn-primary" onClick={() => navigate('/replay')}>
          <Icon name="play" size={13} filled />
          New replay
        </button>
      </header>

      {entries.length === 0 ? (
        <>
          <div className="dash-onboard">
            <h2>Let's get your first session in</h2>
            <p>
              Run a replay, place a few trades, and this page fills in with your
              equity curve, recent sessions, and challenge progress.
            </p>
            <Link className="btn-primary" to="/replay">Open the replay</Link>
          </div>

          <div className="dash-grid">
            <OnboardingChecklist />
            <section className="panel dash-progress">
              <div className="panel-head">
                <span className="panel-head-title">
                  <Icon name="trophy" size={13} />
                  Progress
                </span>
                <Link className="panel-head-link" to="/progress">All badges</Link>
              </div>
              <div className="dash-progress">
                <div className="dash-progress-row">
                  <span>Level {level.level}</span>
                  <span className="mono">{streak > 0 ? `${streak}-day streak` : 'no streak'}</span>
                </div>
                <div className="xp-track">
                  <div className="xp-fill" style={{ width: `${(level.progress * 100).toFixed(1)}%` }} />
                </div>
                <div className="dash-progress-row muted">
                  <span className="mono">{gamification.badges.length} badges</span>
                  <span className="mono">{level.into.toFixed(0)}/{level.needed.toFixed(0)} XP</span>
                </div>
              </div>
            </section>
          </div>
        </>
      ) : (
        <>
          <div className="dash-tiles">
            <Tile label="Net P&L" value={formatCurrency(stats.netPnL)} tone={stats.netPnL >= 0 ? 'good' : 'bad'} />
            <Tile label="Win rate" value={`${stats.winRate.toFixed(1)}%`} tone={stats.winRate >= 50 ? 'good' : 'bad'} />
            <Tile label="Expectancy" value={`${stats.avgR.toFixed(2)}R`} tone={stats.avgR >= 0 ? 'good' : 'bad'} />
            <Tile
              label="Profit factor"
              value={Number.isFinite(stats.profitFactor) ? stats.profitFactor.toFixed(2) : '∞'}
              tone={stats.profitFactor >= 1 ? 'good' : 'bad'}
            />
          </div>

          <div className="dash-grid">
            <section className="panel dash-chart">
              <div className="panel-head">
                <span className="panel-head-title">Cumulative P&L</span>
                <span className="panel-head-meta">All journalled trades</span>
              </div>
              <ResponsiveContainer width="100%" height={220}>
                <AreaChart data={equity} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                  <defs>
                    <linearGradient id="equityFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="var(--accent-blue)" stopOpacity={0.28} />
                      <stop offset="100%" stopColor="var(--accent-blue)" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <XAxis
                    dataKey="i"
                    tick={{ fill: 'var(--text-muted)', fontSize: 11 }}
                    axisLine={{ stroke: 'var(--border-color)' }}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fill: 'var(--text-muted)', fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    contentStyle={{
                      background: 'var(--bg-tertiary)',
                      border: '1px solid var(--border-light)',
                      borderRadius: 6,
                      fontSize: 12,
                    }}
                    labelFormatter={(i) => `Trade ${i}`}
                    formatter={(v) => [formatCurrency(Number(v ?? 0)), 'Cumulative']}
                  />
                  <Area
                    type="monotone"
                    dataKey="pnl"
                    stroke="var(--accent-blue)"
                    strokeWidth={1.75}
                    fill="url(#equityFill)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </section>

            <section className="panel">
              <div className="panel-head">
                <span className="panel-head-title">
                  <Icon name="challenge" size={13} />
                  Challenge
                </span>
              </div>
              {active ? (
                <div className="dash-challenge">
                  <div className="dash-challenge-name">{active.name}</div>
                  <div className="dash-challenge-size mono">
                    ${rulesOf(active).accountSize.toLocaleString()} account
                  </div>
                  <div className="dash-challenge-rules">
                    <span>{active.profit_target_pct}% target</span>
                    <span>{active.daily_loss_pct}% daily</span>
                    <span>{active.max_drawdown_pct}% max DD</span>
                  </div>
                  <Link className="btn-secondary" to="/replay">Continue</Link>
                </div>
              ) : (
                <div className="dash-empty-inline">
                  <p>No challenge running.</p>
                  <Link className="btn-secondary" to="/replay">Start one</Link>
                </div>
              )}

              {challenges.filter((c) => c.status !== 'active').length > 0 && (
                <div className="dash-attempts">
                  {challenges
                    .filter((c) => c.status !== 'active')
                    .slice(0, 4)
                    .map((c) => (
                      <div key={c.id} className="dash-attempt">
                        <span className={`status-dot status-${c.status}`} />
                        <span className="dash-attempt-name">{c.name}</span>
                        <span className="dash-attempt-status">{c.status}</span>
                      </div>
                    ))}
                </div>
              )}
            </section>

            <section className="panel">
              <div className="panel-head">
                <span className="panel-head-title">
                  <Icon name="trophy" size={13} />
                  Progress
                </span>
                <Link className="panel-head-link" to="/progress">All badges</Link>
              </div>
              <div className="dash-progress">
                <div className="dash-progress-row">
                  <span>Level {level.level}</span>
                  <span className="mono">{streak > 0 ? `${streak}-day streak` : 'no streak'}</span>
                </div>
                <div className="xp-track">
                  <div className="xp-fill" style={{ width: `${(level.progress * 100).toFixed(1)}%` }} />
                </div>
                <div className="dash-progress-row muted">
                  <span className="mono">{gamification.badges.length} badges</span>
                  <span className="mono">{level.into.toFixed(0)}/{level.needed.toFixed(0)} XP</span>
                </div>
              </div>
            </section>

            <OnboardingChecklist className="dash-check" />

            {passedChallenge && (
              <section className="panel dash-cert">
                <div className="panel-head">
                  <span className="panel-head-title">
                    <Icon name="trophy" size={13} />
                    Certificate
                  </span>
                </div>
                <div className="cert-body">
                  <div className="cert-title">{passedChallenge.name}</div>
                  <div className="cert-line mono">
                    {passedChallenge.symbol} · $
                    {Number(passedChallenge.account_size).toLocaleString()} account
                  </div>
                  <div className="cert-line mono">
                    Passed {formatDate(new Date(passedChallenge.ended_at ?? Date.now()).getTime())}
                  </div>
                  <div className="cert-line mono">
                    Final equity ${Number(passedChallenge.final_equity ?? 0).toLocaleString()}
                  </div>
                  <button
                    className="btn-secondary"
                    onClick={() => {
                      const text = [
                        `FRBacktest challenge passed — ${passedChallenge.name}`,
                        `${passedChallenge.symbol} · $${Number(passedChallenge.account_size).toLocaleString()} account`,
                        `Final equity $${Number(passedChallenge.final_equity ?? 0).toLocaleString()}`,
                      ].join('\n')
                      void navigator.clipboard?.writeText(text)
                      setCopied(true)
                      window.setTimeout(() => setCopied(false), 1600)
                    }}
                  >
                    <Icon name="check" size={13} />
                    {copied ? 'Copied' : 'Copy summary'}
                  </button>
                </div>
              </section>
            )}

            <section className="panel dash-sessions">
              <div className="panel-head">
                <span className="panel-head-title">Recent sessions</span>
                <span className="panel-head-meta">{sessions.length} saved</span>
              </div>
              {sessions.length === 0 ? (
                <div className="dash-empty-inline">
                  <p>Nothing saved yet.</p>
                </div>
              ) : (
                <div className="dash-session-list">
                  {sessions.slice(0, 5).map((s) => (
                    <button
                      key={s.id}
                      className="dash-session"
                      onClick={() => {
                        void open(s.id)
                        navigate('/replay')
                      }}
                    >
                      <div>
                        <div className="dash-session-name">{s.name}</div>
                        <div className="dash-session-meta mono">
                          {s.symbol} · {(s.trades ?? []).length} trades
                        </div>
                      </div>
                      <Icon name="chevronRight" size={14} />
                    </button>
                  ))}
                </div>
              )}
            </section>

            <section className="panel dash-recent">
              <div className="panel-head">
                <span className="panel-head-title">Latest trades</span>
                <Link className="panel-head-link" to="/journal">Journal</Link>
              </div>
              <div className="dash-trade-list">
                {entries.slice(0, 6).map((e) => (
                  <div key={e.id} className="dash-trade">
                    <span className={`badge-${e.direction}`}>
                      {e.direction === 'long' ? 'L' : 'S'}
                    </span>
                    <span className="dash-trade-symbol mono">{e.symbol}</span>
                    <span className="dash-trade-setup">{e.setup ?? '—'}</span>
                    <span className={`mono dash-trade-pnl ${(e.pnl ?? 0) >= 0 ? 'profit' : 'loss'}`}>
                      {formatCurrency(e.pnl ?? 0)}
                    </span>
                  </div>
                ))}
              </div>
            </section>
          </div>
        </>
      )}
    </div>
  )
}

function Tile({ label, value, tone }: { label: string; value: string; tone?: 'good' | 'bad' }) {
  return (
    <div className="tile">
      <div className="tile-label">{label}</div>
      <div className={`tile-value mono ${tone ?? ''}`}>{value}</div>
    </div>
  )
}
