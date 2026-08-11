import { useEffect, useMemo } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Area, AreaChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { useAuthStore, usePlan } from '../store/authStore'
import { useJournalStore } from '../store/journalStore'
import { useChallengeStore, rulesOf } from '../store/challengeStore'
import { useGamificationStore, useStreak } from '../store/gamificationStore'
import { levelFromXp } from '../utils/gamification'
import { planConfig } from '../config/plans'
import { summarise } from '../utils/journalStats'
import { formatCurrency, formatNumber } from '../utils/format'
import type { JournalEntry } from '../types/journal'
import OnboardingChecklist from '../components/Progress/OnboardingChecklist'
import Icon, { type IconName } from '../components/ui/Icon'
import './dashboard.css'

/** Radial progress ring (SVG, no library). */
function Ring({ pct }: { pct: number }) {
  const r = 46
  const c = 2 * Math.PI * r
  const clamped = Math.max(0, Math.min(100, pct))
  const off = c * (1 - clamped / 100)
  return (
    <svg viewBox="0 0 120 120" className="dpv-ring">
      <circle cx="60" cy="60" r={r} className="dpv-ring-track" />
      <circle
        cx="60"
        cy="60"
        r={r}
        className="dpv-ring-value"
        strokeDasharray={c}
        strokeDashoffset={off}
        transform="rotate(-90 60 60)"
      />
      <text x="60" y="56" className="dpv-ring-pct">{Math.round(clamped)}%</text>
      <text x="60" y="76" className="dpv-ring-cap">to target</text>
    </svg>
  )
}

function sparkPath(values: number[]) {
  if (values.length < 2) return null
  const min = Math.min(...values)
  const max = Math.max(...values)
  const w = 190
  const h = 48
  const span = max - min || 1
  const line = values
    .map((v, i) => {
      const x = (i / (values.length - 1)) * w
      const y = h - ((v - min) / span) * (h - 6) - 3
      return `${i === 0 ? 'M' : 'L'}${x.toFixed(1)} ${y.toFixed(1)}`
    })
    .join(' ')
  return { line, area: `${line} L${w} ${h} L0 ${h} Z`, w, h }
}

export default function DashboardPage() {
  const navigate = useNavigate()
  const profile = useAuthStore((s) => s.profile)
  const plan = usePlan()

  const entries = useJournalStore((s) => s.entries)
  const loadJournal = useJournalStore((s) => s.load)
  const { challenges, active, load: loadChallenges } = useChallengeStore()
  const gamification = useGamificationStore()
  const streak = useStreak()

  useEffect(() => {
    void loadJournal()
    void loadChallenges()
  }, [loadJournal, loadChallenges])

  const stats = useMemo(() => summarise(entries), [entries])
  const level = useMemo(() => levelFromXp(gamification.xp), [gamification.xp])
  const passedCount = challenges.filter((c) => c.status === 'passed').length

  // Cumulative P&L in chronological order — entries arrive newest-first.
  const equity = useMemo(() => {
    let running = 0
    return [...entries]
      .sort((a, b) => a.entry_time - b.entry_time)
      .map((e, i) => ({ i: i + 1, pnl: (running += e.pnl ?? 0) }))
  }, [entries])

  const spark = useMemo(() => sparkPath(equity.slice(-14).map((d) => d.pnl)), [equity])

  // Edge by setup: average R per setup, best four with a positive sample.
  const setups = useMemo(() => {
    const map = new Map<string, JournalEntry[]>()
    for (const e of entries) {
      if (!e.setup) continue
      const list = map.get(e.setup) ?? []
      list.push(e)
      map.set(e.setup, list)
    }
    return [...map.entries()]
      .map(([name, list]) => ({
        name,
        r: list.reduce((s, e) => s + (e.r_multiple ?? 0), 0) / list.length,
      }))
      .sort((a, b) => b.r - a.r)
      .slice(0, 4)
  }, [entries])

  const firstName = profile?.display_name?.split(' ')[0] ?? 'there'

  // Challenge progress toward the profit target (approx. from journal P&L).
  const challengePct = active
    ? (stats.netPnL / ((rulesOf(active).accountSize * active.profit_target_pct) / 100)) * 100
    : 0

  if (entries.length === 0) {
    return (
      <div className="dpv">
        <header className="dpv-hero">
          <div className="dpv-hero-main">
            <span className="dpv-hero-greet">Welcome, {firstName} · {planConfig(plan).name}</span>
            <div className="dpv-hero-equity">
              <span className="dpv-hero-value">Let&rsquo;s get your first session in</span>
            </div>
            <span className="dpv-hero-sub">
              Run a replay, place a few trades, and this page fills with your equity curve,
              edge breakdown, and challenge progress.
            </span>
          </div>
          <div className="dpv-hero-side">
            <button className="dpv-cta" onClick={() => navigate('/replay')}>
              <Icon name="play" size={13} filled />
              Open the replay
            </button>
          </div>
        </header>
        <OnboardingChecklist />
      </div>
    )
  }

  return (
    <div className="dpv">
      {/* Hero */}
      <header className="dpv-hero">
        <div className="dpv-hero-main">
          <span className="dpv-hero-greet">Welcome back, {firstName} · {planConfig(plan).name}</span>
          <div className="dpv-hero-equity">
            <span className={`dpv-hero-value ${stats.netPnL >= 0 ? '' : 'neg'}`}>
              {formatCurrency(stats.netPnL)}
            </span>
            <span className={`dpv-chip ${stats.avgR >= 0 ? 'up' : 'down'}`}>
              <Icon name={stats.avgR >= 0 ? 'arrowUp' : 'arrowDown'} size={12} />
              {stats.avgR.toFixed(2)}R avg
            </span>
          </div>
          <span className="dpv-hero-sub">
            Net P&amp;L · {entries.length} trades logged
            {streak > 0 ? ` · ${streak}-day streak` : ''}
          </span>
        </div>
        <div className="dpv-hero-side">
          {spark && (
            <svg className="dpv-spark" viewBox={`0 0 ${spark.w} ${spark.h}`} preserveAspectRatio="none">
              <defs>
                <linearGradient id="dashSpark" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="var(--accent-green)" stopOpacity={0.35} />
                  <stop offset="100%" stopColor="var(--accent-green)" stopOpacity={0} />
                </linearGradient>
              </defs>
              <path d={spark.area} fill="url(#dashSpark)" stroke="none" />
              <path d={spark.line} fill="none" stroke="var(--accent-green)" strokeWidth={2} vectorEffect="non-scaling-stroke" />
            </svg>
          )}
          <button className="dpv-cta" onClick={() => navigate('/replay')}>
            <Icon name="play" size={13} filled />
            New replay
          </button>
        </div>
      </header>

      {/* KPI row */}
      <div className="dpv-kpis">
        <Kpi label="Win rate" value={`${stats.winRate.toFixed(1)}%`} sub={`${stats.wins}/${stats.total} trades`} icon="target" up={stats.winRate >= 50} />
        <Kpi label="Profit factor" value={formatNumber(stats.profitFactor)} sub="gross win / loss" icon="trophy" up={stats.profitFactor >= 1} />
        <Kpi label="Expectancy" value={`${stats.avgR.toFixed(2)}R`} sub="per trade" icon="flag" up={stats.avgR >= 0} />
        <Kpi label="Best trade" value={`${stats.bestR > 0 ? '+' : ''}${stats.bestR.toFixed(1)}R`} sub="single best R" icon="stats" up={stats.bestR >= 0} />
      </div>

      {/* Main grid */}
      <div className="dpv-grid">
        <section className="dpv-panel dpv-equity">
          <div className="dpv-panel-head">
            <span className="dpv-panel-title">Equity curve</span>
            <span className="dpv-panel-meta">cumulative P&amp;L · all trades</span>
          </div>
          <div className="dpv-chart">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={equity} margin={{ top: 10, right: 8, bottom: 0, left: -8 }}>
                <defs>
                  <linearGradient id="dashEquity" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="var(--accent-blue)" stopOpacity={0.32} />
                    <stop offset="100%" stopColor="var(--accent-blue)" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <XAxis dataKey="i" hide />
                <YAxis hide domain={['auto', 'auto']} />
                <Tooltip
                  cursor={{ stroke: 'var(--border-light)' }}
                  contentStyle={{
                    background: 'var(--bg-tertiary)',
                    border: '1px solid var(--border-light)',
                    borderRadius: 8,
                    fontSize: 12,
                  }}
                  labelFormatter={(i) => `Trade ${i}`}
                  formatter={(v) => [formatCurrency(Number(v ?? 0)), 'Cumulative']}
                />
                <Area type="monotone" dataKey="pnl" stroke="var(--accent-blue)" strokeWidth={2.5} fill="url(#dashEquity)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="dpv-panel dpv-challenge">
          <div className="dpv-panel-head">
            <span className="dpv-panel-title">Active challenge</span>
            {active && <span className="dpv-badge live">Live</span>}
          </div>
          {active ? (
            <>
              <Ring pct={challengePct} />
              <div className="dpv-rules">
                <Rule label="Profit target" pct={Math.max(0, Math.min(100, challengePct))} tone="good" caption={`${active.profit_target_pct}% goal`} />
                <Rule label="Daily loss limit" pct={100} tone="warn" caption={`${active.daily_loss_pct}% cap`} />
                <Rule label="Max drawdown" pct={100} tone="warn" caption={`${active.max_drawdown_pct}% cap`} />
              </div>
            </>
          ) : (
            <div className="dpv-challenge-empty">
              <p>No challenge running.</p>
              <button className="dpv-cta" onClick={() => navigate('/replay')}>
                <Icon name="challenge" size={13} />
                Start a challenge
              </button>
              {passedCount > 0 && (
                <span className="dpv-panel-meta">{passedCount} passed so far</span>
              )}
            </div>
          )}
        </section>
      </div>

      {/* Lower grid */}
      <div className="dpv-grid dpv-grid-2">
        <section className="dpv-panel">
          <div className="dpv-panel-head">
            <span className="dpv-panel-title">Edge by setup</span>
            <span className="dpv-panel-meta">avg R</span>
          </div>
          {setups.length === 0 ? (
            <p className="dpv-panel-meta">Tag your trades with a setup to see this.</p>
          ) : (
            <div className="dpv-edge">
              {setups.map((s) => {
                const pos = s.r >= 0
                const width = Math.min(100, Math.abs(s.r) * 90)
                return (
                  <div key={s.name} className="dpv-edge-row">
                    <span className="dpv-edge-name">{s.name}</span>
                    <div className="dpv-edge-track">
                      <div className={`dpv-edge-fill ${pos ? 'pos' : 'neg'}`} style={{ width: `${width}%` }} />
                    </div>
                    <span className={`dpv-edge-r mono ${pos ? 'pos' : 'neg'}`}>
                      {s.r > 0 ? '+' : ''}{s.r.toFixed(2)}R
                    </span>
                  </div>
                )
              })}
            </div>
          )}
        </section>

        <section className="dpv-panel">
          <div className="dpv-panel-head">
            <span className="dpv-panel-title">Recent trades</span>
            <Link className="dpv-panel-meta" to="/journal">Journal →</Link>
          </div>
          <div className="dpv-trades">
            {entries.slice(0, 5).map((e) => {
              const r = e.r_multiple ?? 0
              const pnl = e.pnl ?? 0
              return (
                <div key={e.id} className="dpv-trade">
                  <span className={`dpv-dir ${e.direction}`}>{e.direction === 'long' ? 'L' : 'S'}</span>
                  <span className="dpv-trade-sym">{e.symbol}</span>
                  <span className={`dpv-trade-r mono ${r >= 0 ? 'pos' : 'neg'}`}>
                    {r > 0 ? '+' : ''}{r.toFixed(1)}R
                  </span>
                  <span className={`dpv-trade-pnl mono ${pnl >= 0 ? 'pos' : 'neg'}`}>
                    {formatCurrency(pnl)}
                  </span>
                </div>
              )
            })}
          </div>
        </section>
      </div>

      {/* Streak / progress strip */}
      <section className="dpv-panel dpv-streak">
        <div className="dpv-streak-block">
          <span className="dpv-streak-num mono">Lv {level.level}</span>
          <span className="dpv-streak-cap">{level.into.toFixed(0)} / {level.needed.toFixed(0)} XP to next</span>
          <div className="dpv-streak-bar"><div style={{ width: `${(level.progress * 100).toFixed(0)}%` }} /></div>
        </div>
        <div className="dpv-streak-block">
          <span className="dpv-streak-num mono">{streak}<Icon name="flame" size={16} /></span>
          <span className="dpv-streak-cap">day streak</span>
        </div>
        <div className="dpv-streak-block">
          <span className="dpv-streak-num mono">{gamification.badges.length}</span>
          <span className="dpv-streak-cap">badges earned</span>
        </div>
        <div className="dpv-streak-block">
          <span className="dpv-streak-num mono">{passedCount}</span>
          <span className="dpv-streak-cap">challenges funded</span>
        </div>
      </section>

      <OnboardingChecklist />
    </div>
  )
}

function Kpi({ label, value, sub, icon, up }: { label: string; value: string; sub: string; icon: IconName; up: boolean }) {
  return (
    <div className={`dpv-kpi ${up ? 'up' : 'down'}`}>
      <div className="dpv-kpi-top">
        <span className="dpv-kpi-icon"><Icon name={icon} size={14} /></span>
        <span className="dpv-kpi-label">{label}</span>
      </div>
      <span className="dpv-kpi-value mono">{value}</span>
      <span className="dpv-kpi-sub">{sub}</span>
    </div>
  )
}

function Rule({ label, pct, tone, caption }: { label: string; pct: number; tone: string; caption: string }) {
  return (
    <div className="dpv-rule">
      <div className="dpv-rule-top">
        <span>{label}</span>
        <span className="mono">{Math.round(pct)}%</span>
      </div>
      <div className="dpv-rule-track">
        <div className={`dpv-rule-fill ${tone}`} style={{ width: `${Math.max(0, Math.min(100, pct))}%` }} />
      </div>
      <span className="dpv-rule-cap">{caption}</span>
    </div>
  )
}
