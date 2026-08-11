import { useMemo } from 'react'
import { Area, AreaChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import Icon, { type IconName } from '../components/ui/Icon'
import usePageMeta from '../hooks/usePageMeta'
import './dashboard.css'

/**
 * NON-DESTRUCTIVE design concept for the dashboard. Reachable at
 * /dashboard-preview so it can be compared side-by-side with the live
 * /dashboard. Uses self-contained sample data — it never reads the journal,
 * so it always shows a realistic account rather than whatever is logged.
 *
 * If we adopt this look, the real DashboardPage gets rewired to feed live
 * data into these same components and the sample constants below are removed.
 */

// --- Sample data -----------------------------------------------------------
const EQUITY = (() => {
  let v = 42000
  const out: { i: number; equity: number }[] = []
  for (let i = 0; i <= 40; i++) {
    v += Math.sin(i / 3) * 320 + (i > 12 ? 240 : 90) + (i % 5 === 0 ? -180 : 120)
    out.push({ i, equity: Math.round(v) })
  }
  return out
})()

/** Precomputed inline sparkline path from the last 14 equity points. */
const SPARK_PATH = (() => {
  const pts = EQUITY.slice(-14).map((d) => d.equity)
  const min = Math.min(...pts)
  const max = Math.max(...pts)
  const w = 190
  const h = 48
  const span = max - min || 1
  const line = pts
    .map((v, i) => {
      const x = (i / (pts.length - 1)) * w
      const y = h - ((v - min) / span) * (h - 6) - 3
      return `${i === 0 ? 'M' : 'L'}${x.toFixed(1)} ${y.toFixed(1)}`
    })
    .join(' ')
  return { line, area: `${line} L${w} ${h} L0 ${h} Z`, w, h }
})()

const KPIS: { label: string; value: string; delta: string; up: boolean; icon: IconName }[] = [
  { label: 'Net P&L', value: '+$12,480', delta: '+4.2% wk', up: true, icon: 'stats' },
  { label: 'Win rate', value: '58.4%', delta: '+2.1 pts', up: true, icon: 'target' },
  { label: 'Profit factor', value: '2.14', delta: '+0.18', up: true, icon: 'trophy' },
  { label: 'Expectancy', value: '+0.31R', delta: '−0.02R', up: false, icon: 'flag' },
]

const SETUPS = [
  { name: 'Breakout', r: 0.62, wr: 64, pos: true },
  { name: 'Pullback', r: 0.41, wr: 57, pos: true },
  { name: 'Trend continuation', r: 0.33, wr: 55, pos: true },
  { name: 'Reversal', r: -0.18, wr: 38, pos: false },
]

const TRADES = [
  { sym: 'EURUSD', dir: 'long', r: 1.8, pnl: 540 },
  { sym: 'GBPUSD', dir: 'short', r: 2.3, pnl: 690 },
  { sym: 'XAUUSD', dir: 'long', r: -1.0, pnl: -300 },
  { sym: 'USDJPY', dir: 'short', r: 0.9, pnl: 270 },
  { sym: 'BTCUSD', dir: 'long', r: 3.1, pnl: 930 },
]

const CHALLENGE = { target: 8, progress: 62, dailyLoss: 34, maxDD: 41 }

function Ring({ pct }: { pct: number }) {
  const r = 46
  const c = 2 * Math.PI * r
  const off = c * (1 - pct / 100)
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
      <text x="60" y="56" className="dpv-ring-pct">{pct}%</text>
      <text x="60" y="76" className="dpv-ring-cap">to target</text>
    </svg>
  )
}

export default function DashboardPreviewPage() {
  usePageMeta({
    title: 'Dashboard preview — FRBacktest',
    description: 'Design concept for the FRBacktest dashboard.',
    path: '/dashboard-preview',
  })
  const equityNow = EQUITY[EQUITY.length - 1].equity
  const domain = useMemo(() => {
    const vals = EQUITY.map((d) => d.equity)
    return [Math.min(...vals) - 500, Math.max(...vals) + 500]
  }, [])

  return (
    <div className="dpv">
      {/* Hero */}
      <header className="dpv-hero">
        <div className="dpv-hero-main">
          <span className="dpv-hero-greet">Good evening, kd · Elite</span>
          <div className="dpv-hero-equity">
            <span className="dpv-hero-value mono">${equityNow.toLocaleString()}</span>
            <span className="dpv-chip up">
              <Icon name="arrowUp" size={12} />
              +18.4% all-time
            </span>
          </div>
          <span className="dpv-hero-sub">Account equity · 214 trades logged · 12-day streak</span>
        </div>
        <div className="dpv-hero-side">
          <svg className="dpv-spark" viewBox={`0 0 ${SPARK_PATH.w} ${SPARK_PATH.h}`} preserveAspectRatio="none">
            <defs>
              <linearGradient id="dpvSpark" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--accent-green)" stopOpacity={0.35} />
                <stop offset="100%" stopColor="var(--accent-green)" stopOpacity={0} />
              </linearGradient>
            </defs>
            <path d={SPARK_PATH.area} fill="url(#dpvSpark)" stroke="none" />
            <path d={SPARK_PATH.line} fill="none" stroke="var(--accent-green)" strokeWidth={2} vectorEffect="non-scaling-stroke" />
          </svg>
          <button className="dpv-cta">
            <Icon name="play" size={13} filled />
            New replay
          </button>
        </div>
      </header>

      {/* KPI row */}
      <div className="dpv-kpis">
        {KPIS.map((k) => (
          <div key={k.label} className={`dpv-kpi ${k.up ? 'up' : 'down'}`}>
            <div className="dpv-kpi-top">
              <span className="dpv-kpi-icon"><Icon name={k.icon} size={14} /></span>
              <span className="dpv-kpi-label">{k.label}</span>
            </div>
            <span className="dpv-kpi-value mono">{k.value}</span>
            <span className={`dpv-kpi-delta ${k.up ? 'up' : 'down'}`}>
              <Icon name={k.up ? 'arrowUp' : 'arrowDown'} size={11} />
              {k.delta}
            </span>
          </div>
        ))}
      </div>

      {/* Main grid */}
      <div className="dpv-grid">
        <section className="dpv-panel dpv-equity">
          <div className="dpv-panel-head">
            <span className="dpv-panel-title">Equity curve</span>
            <div className="dpv-seg">
              <button className="on">1M</button>
              <button>3M</button>
              <button>1Y</button>
              <button>All</button>
            </div>
          </div>
          <div className="dpv-chart">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={EQUITY} margin={{ top: 10, right: 8, bottom: 0, left: -8 }}>
                <defs>
                  <linearGradient id="dpvEquity" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="var(--accent-blue)" stopOpacity={0.32} />
                    <stop offset="100%" stopColor="var(--accent-blue)" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <XAxis dataKey="i" hide />
                <YAxis domain={domain} hide />
                <Tooltip
                  cursor={{ stroke: 'var(--border-light)' }}
                  contentStyle={{
                    background: 'var(--bg-tertiary)',
                    border: '1px solid var(--border-light)',
                    borderRadius: 8,
                    fontSize: 12,
                  }}
                  labelFormatter={() => ''}
                  formatter={(v) => [`$${Number(v).toLocaleString()}`, 'Equity']}
                />
                <Area type="monotone" dataKey="equity" stroke="var(--accent-blue)" strokeWidth={2.5} fill="url(#dpvEquity)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="dpv-panel dpv-challenge">
          <div className="dpv-panel-head">
            <span className="dpv-panel-title">Active challenge</span>
            <span className="dpv-badge live">Live</span>
          </div>
          <Ring pct={CHALLENGE.progress} />
          <div className="dpv-rules">
            <Rule label="Profit target" pct={CHALLENGE.progress} tone="good" caption={`${CHALLENGE.target}% goal`} />
            <Rule label="Daily loss used" pct={CHALLENGE.dailyLoss} tone="warn" caption="limit 5%" />
            <Rule label="Max drawdown used" pct={CHALLENGE.maxDD} tone="warn" caption="limit 10%" />
          </div>
        </section>
      </div>

      {/* Lower grid */}
      <div className="dpv-grid dpv-grid-2">
        <section className="dpv-panel">
          <div className="dpv-panel-head">
            <span className="dpv-panel-title">Edge by setup</span>
            <span className="dpv-panel-meta">avg R · last 90 days</span>
          </div>
          <div className="dpv-edge">
            {SETUPS.map((s) => {
              const width = Math.min(100, Math.abs(s.r) * 90)
              return (
                <div key={s.name} className="dpv-edge-row">
                  <span className="dpv-edge-name">{s.name}</span>
                  <div className="dpv-edge-track">
                    <div
                      className={`dpv-edge-fill ${s.pos ? 'pos' : 'neg'}`}
                      style={{ width: `${width}%` }}
                    />
                  </div>
                  <span className={`dpv-edge-r mono ${s.pos ? 'pos' : 'neg'}`}>
                    {s.r > 0 ? '+' : ''}{s.r.toFixed(2)}R
                  </span>
                </div>
              )
            })}
          </div>
        </section>

        <section className="dpv-panel">
          <div className="dpv-panel-head">
            <span className="dpv-panel-title">Recent trades</span>
            <span className="dpv-panel-meta">last 5</span>
          </div>
          <div className="dpv-trades">
            {TRADES.map((t, i) => (
              <div key={i} className="dpv-trade">
                <span className={`dpv-dir ${t.dir}`}>{t.dir === 'long' ? 'L' : 'S'}</span>
                <span className="dpv-trade-sym">{t.sym}</span>
                <span className={`dpv-trade-r mono ${t.r >= 0 ? 'pos' : 'neg'}`}>
                  {t.r > 0 ? '+' : ''}{t.r.toFixed(1)}R
                </span>
                <span className={`dpv-trade-pnl mono ${t.pnl >= 0 ? 'pos' : 'neg'}`}>
                  {t.pnl >= 0 ? '+' : '−'}${Math.abs(t.pnl)}
                </span>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Streak strip */}
      <section className="dpv-panel dpv-streak">
        <div className="dpv-streak-block">
          <span className="dpv-streak-num mono">Lv 7</span>
          <span className="dpv-streak-cap">2,140 / 2,400 XP to Lv 8</span>
          <div className="dpv-streak-bar"><div style={{ width: '78%' }} /></div>
        </div>
        <div className="dpv-streak-block">
          <span className="dpv-streak-num mono">12<Icon name="flame" size={16} /></span>
          <span className="dpv-streak-cap">day streak · best 21</span>
        </div>
        <div className="dpv-streak-block">
          <span className="dpv-streak-num mono">9</span>
          <span className="dpv-streak-cap">badges earned</span>
        </div>
        <div className="dpv-streak-block">
          <span className="dpv-streak-num mono">3</span>
          <span className="dpv-streak-cap">challenges funded</span>
        </div>
      </section>

      <p className="dpv-note">
        Preview concept · sample data · non-destructive. The live dashboard is unchanged at{' '}
        <code>/dashboard</code>.
      </p>
    </div>
  )
}

function Rule({ label, pct, tone, caption }: { label: string; pct: number; tone: string; caption: string }) {
  return (
    <div className="dpv-rule">
      <div className="dpv-rule-top">
        <span>{label}</span>
        <span className="mono">{pct}%</span>
      </div>
      <div className="dpv-rule-track">
        <div className={`dpv-rule-fill ${tone}`} style={{ width: `${pct}%` }} />
      </div>
      <span className="dpv-rule-cap">{caption}</span>
    </div>
  )
}
