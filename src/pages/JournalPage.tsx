import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useJournalStore } from '../store/journalStore'
import { usePlan } from '../store/authStore'
import { useNotificationStore } from '../store/notificationStore'
import { planConfig, hasFeature } from '../config/plans'
import { breakdownBy, summarise } from '../utils/journalStats'
import { formatCurrency, formatDate } from '../utils/format'
import { exportJournalCsv } from '../utils/export'
import JournalEntryDrawer from '../components/Journal/JournalEntryDrawer'
import MonteCarloPanel from '../components/Journal/MonteCarloPanel'
import InsightsPanel from '../components/Journal/InsightsPanel'
import PlanGate from '../components/Auth/PlanGate'
import type { JournalEntry } from '../types/journal'
import Icon from '../components/ui/Icon'

type Outcome = 'all' | 'wins' | 'losses'
type GroupBy = 'setup' | 'tags' | 'emotion' | 'symbol'

const GROUPS: { id: GroupBy; label: string; pick: (e: JournalEntry) => string[] }[] = [
  { id: 'setup', label: 'Setup', pick: (e) => (e.setup ? [e.setup] : []) },
  { id: 'tags', label: 'Tags', pick: (e) => e.tags },
  { id: 'emotion', label: 'Emotion', pick: (e) => (e.emotion ? [e.emotion] : []) },
  { id: 'symbol', label: 'Market', pick: (e) => [e.symbol] },
]

export default function JournalPage() {
  const { entries, loading, error, limitHit, load, clearError } = useJournalStore()
  const plan = usePlan()
  const cap = planConfig(plan).maxJournalEntries

  const [outcome, setOutcome] = useState<Outcome>('all')
  const [setupFilter, setSetupFilter] = useState<string>('')
  const [search, setSearch] = useState('')
  const [groupBy, setGroupBy] = useState<GroupBy>('setup')
  const [selected, setSelected] = useState<string | null>(null)

  useEffect(() => {
    void load()
  }, [load])

  // The one milestone worth pushing: expectancy turned positive. Notified once
  // per browser, so it stays a small, real moment rather than a nag.
  useEffect(() => {
    if (entries.length < 10) return
    const exp = summarise(entries).expectancy
    if (exp <= 0) return
    const key = 'frb:expectancy-notified'
    if (localStorage.getItem(key)) return
    localStorage.setItem(key, '1')
    useNotificationStore
      .getState()
      .notify({
        icon: 'sparkles',
        title: 'Positive expectancy',
        body: `${entries.length} trades average ${exp.toFixed(2)}R. The edge is measurable — protect it.`,
        link: '/journal',
      })
  }, [entries])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return entries.filter((e) => {
      if (outcome === 'wins' && (e.pnl ?? 0) < 0) return false
      if (outcome === 'losses' && (e.pnl ?? 0) >= 0) return false
      if (setupFilter && e.setup !== setupFilter) return false
      if (q) {
        const hay = [e.symbol, e.setup, e.emotion, e.notes, ...e.tags]
          .filter(Boolean)
          .join(' ')
          .toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    })
  }, [entries, outcome, setupFilter, search])

  const stats = useMemo(() => summarise(filtered), [filtered])
  const group = GROUPS.find((g) => g.id === groupBy)!
  const breakdown = useMemo(
    () => breakdownBy(filtered, group.pick),
    [filtered, group]
  )

  const setups = useMemo(
    () => [...new Set(entries.map((e) => e.setup).filter(Boolean) as string[])].sort(),
    [entries]
  )

  const selectedEntry = entries.find((e) => e.id === selected) ?? null

  if (loading && entries.length === 0) {
    return <div className="journal-page"><div className="admin-empty">Loading journal…</div></div>
  }

  return (
    <div className="journal-page">
      <header className="journal-head">
        <div>
          <h1>Journal</h1>
          <p>
            {entries.length} logged trade{entries.length === 1 ? '' : 's'}
            {cap >= 0 && <> · {cap} max on {planConfig(plan).name}</>}
            {stats.unannotated > 0 && (
              <> · <strong>{stats.unannotated} unannotated</strong></>
            )}
          </p>
        </div>
        <button
          className="btn-secondary"
          disabled={!hasFeature(plan, 'exportCsv')}
          title={
            hasFeature(plan, 'exportCsv')
              ? 'Download the filtered trades as CSV'
              : 'CSV export is a Pro feature'
          }
          onClick={() => exportJournalCsv(filtered)}
        >
          <Icon name="download" size={13} />
          Export CSV
        </button>
      </header>

      {error && (
        <div className="auth-error journal-alert">
          <span>
            {limitHit ? (
              <>
                You've hit the {planConfig(plan).name} journal limit of {cap} entries.
                Newer trades aren't being saved.
              </>
            ) : (
              error
            )}
          </span>
          {limitHit ? (
            <Link className="journal-alert-cta" to="/upgrade">See plans</Link>
          ) : (
            <button className="journal-alert-cta" onClick={clearError}>Dismiss</button>
          )}
        </div>
      )}

      {entries.length === 0 ? (
        <div className="journal-empty">
          <div className="journal-empty-icon"><Icon name="journal" size={26} /></div>
          <h2>Nothing logged yet</h2>
          <p>
            Every trade you close during a replay lands here automatically. Come
            back after a session to tag setups and write up what happened.
          </p>
          <Link className="btn-primary" to="/replay">Start a replay</Link>
        </div>
      ) : (
        <>
          <div className="journal-stats">
            <Stat label="Trades" value={String(stats.total)} />
            <Stat
              label="Win rate"
              value={`${stats.winRate.toFixed(1)}%`}
              tone={stats.winRate >= 50 ? 'good' : 'bad'}
            />
            <Stat
              label="Net P&L"
              value={formatCurrency(stats.netPnL)}
              tone={stats.netPnL >= 0 ? 'good' : 'bad'}
            />
            <Stat
              label="Expectancy"
              value={`${stats.avgR.toFixed(2)}R`}
              tone={stats.avgR >= 0 ? 'good' : 'bad'}
            />
            <Stat
              label="Profit factor"
              value={Number.isFinite(stats.profitFactor) ? stats.profitFactor.toFixed(2) : '∞'}
              tone={stats.profitFactor >= 1 ? 'good' : 'bad'}
            />
            <Stat label="Best / worst" value={`${stats.bestR.toFixed(1)}R / ${stats.worstR.toFixed(1)}R`} />
          </div>

          <section className="journal-breakdown">
            <div className="breakdown-head">
              <h2>Performance by</h2>
              <div className="seg-control">
                {GROUPS.map((g) => (
                  <button
                    key={g.id}
                    className={`seg ${groupBy === g.id ? 'seg-on' : ''}`}
                    onClick={() => setGroupBy(g.id)}
                  >
                    {g.label}
                  </button>
                ))}
              </div>
            </div>

            {breakdown.length === 0 ? (
              <div className="admin-empty">
                Nothing tagged with {group.label.toLowerCase()} yet — open a trade
                below and tag it.
              </div>
            ) : (
              <div className="breakdown-rows">
                {breakdown.map((b) => (
                  <div key={b.label} className="breakdown-row">
                    <span className="breakdown-label">{b.label}</span>
                    <span className="breakdown-count">{b.trades}</span>
                    <div className="breakdown-bar">
                      <div
                        className={`breakdown-fill ${b.avgR >= 0 ? 'good' : 'bad'}`}
                        style={{
                          width: `${Math.min(100, Math.abs(b.avgR) * 40)}%`,
                        }}
                      />
                    </div>
                    <span className={`mono breakdown-r ${b.avgR >= 0 ? 'profit' : 'loss'}`}>
                      {b.avgR.toFixed(2)}R
                    </span>
                    <span className="mono breakdown-wr">{b.winRate.toFixed(0)}%</span>
                  </div>
                ))}
              </div>
            )}
          </section>

          <InsightsPanel entries={filtered} />

          <PlanGate
            feature="monteCarlo"
            fallback={
              <section className="panel mc-locked">
                <div className="panel-head">
                  <span className="panel-head-title">
                    <Icon name="lock" size={13} />
                    Monte Carlo
                  </span>
                </div>
                <p className="mc-explain">
                  Reshuffle your results thousands of times to see the range of
                  outcomes your edge can produce — and what position size does to
                  your risk of ruin.
                </p>
                <Link className="btn-secondary" to="/upgrade">Unlock with Pro</Link>
              </section>
            }
          >
            <MonteCarloPanel entries={filtered} />
          </PlanGate>

          <div className="journal-filters">
            <div className="seg-control">
              {(['all', 'wins', 'losses'] as Outcome[]).map((o) => (
                <button
                  key={o}
                  className={`seg ${outcome === o ? 'seg-on' : ''}`}
                  onClick={() => setOutcome(o)}
                >
                  {o[0].toUpperCase() + o.slice(1)}
                </button>
              ))}
            </div>

            <select
              className="admin-select"
              value={setupFilter}
              onChange={(e) => setSetupFilter(e.target.value)}
            >
              <option value="">All setups</option>
              {setups.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>

            <input
              className="admin-search"
              placeholder="Search notes, tags, markets…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <div className="admin-table-wrap">
            <table className="admin-table journal-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Market</th>
                  <th>Side</th>
                  <th>Setup</th>
                  <th>Tags</th>
                  <th className="num">R</th>
                  <th className="num">P&L</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((e) => (
                  <tr
                    key={e.id}
                    className="journal-row"
                    onClick={() => setSelected(e.id)}
                  >
                    <td className="admin-date">{formatDate(e.entry_time)}</td>
                    <td className="mono">{e.symbol}</td>
                    <td>
                      <span className={`badge-${e.direction}`}>
                        {e.direction.toUpperCase()}
                      </span>
                    </td>
                    <td>{e.setup ?? <span className="muted">—</span>}</td>
                    <td>
                      {e.tags.length === 0 ? (
                        <span className="muted">—</span>
                      ) : (
                        <div className="tag-cell">
                          {e.tags.slice(0, 2).map((t) => (
                            <span key={t} className="tag-pill">{t}</span>
                          ))}
                          {e.tags.length > 2 && (
                            <span className="tag-pill">+{e.tags.length - 2}</span>
                          )}
                        </div>
                      )}
                    </td>
                    <td className={`mono num ${(e.r_multiple ?? 0) >= 0 ? 'profit' : 'loss'}`}>
                      {e.r_multiple?.toFixed(2) ?? '—'}
                    </td>
                    <td className={`mono num ${(e.pnl ?? 0) >= 0 ? 'profit' : 'loss'}`}>
                      {formatCurrency(e.pnl ?? 0)}
                    </td>
                    <td className="journal-chevron">
                      <Icon name="chevronRight" size={14} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {filtered.length === 0 && (
            <div className="admin-empty">No trades match these filters.</div>
          )}
        </>
      )}

      {selectedEntry && (
        <JournalEntryDrawer
          entry={selectedEntry}
          onClose={() => setSelected(null)}
        />
      )}
    </div>
  )
}

function Stat({
  label,
  value,
  tone,
}: {
  label: string
  value: string
  tone?: 'good' | 'bad'
}) {
  return (
    <div className="journal-stat">
      <div className="journal-stat-label">{label}</div>
      <div className={`journal-stat-value mono ${tone ?? ''}`}>{value}</div>
    </div>
  )
}
