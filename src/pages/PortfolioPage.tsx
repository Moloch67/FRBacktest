import { useEffect, useMemo, useState } from 'react'
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { INSTRUMENTS } from '../data/instruments'
import { loadCandles } from '../data/loadCandles'
import {
  alignSeries,
  returnsOf,
  covarianceMatrix,
  correlationMatrix,
  backtest,
  statsOf,
  weightsFor,
  type Strategy,
} from '../utils/portfolio'
import { useGamificationStore } from '../store/gamificationStore'
import { formatPercent } from '../utils/format'
import Icon from '../components/ui/Icon'
import type { OHLCV } from '../types'

const WINDOWS: { label: string; hours: number }[] = [
  { label: '3M', hours: 3 * 30 * 24 },
  { label: '6M', hours: 6 * 30 * 24 },
  { label: '1Y', hours: 365 * 24 },
  { label: 'All', hours: Infinity },
]

const REBALANCE: { label: string; candles: number }[] = [
  { label: 'Never', candles: 0 },
  { label: 'Daily', candles: 24 },
  { label: 'Weekly', candles: 24 * 7 },
]

const STRATEGIES: { id: Strategy; label: string; color: string }[] = [
  { id: 'equal', label: 'Equal weight', color: 'var(--text-muted)' },
  { id: 'minvar', label: 'Min variance', color: 'var(--accent-blue)' },
  { id: 'riskparity', label: 'Risk parity', color: 'var(--accent-purple)' },
]

const STRAT_COPY: Record<Strategy, string> = {
  equal: 'Splits the account evenly. Simple, diversified, hard to argue with.',
  minvar: 'Solves for the weights with the lowest historical variance — no regard for return, so it can sit out a strong trend.',
  riskparity: 'Equalises each asset\u2019s contribution to risk, so volatile assets (crypto) get sized down automatically.',
}

/**
 * Portfolio backtester over all four markets on the shared timeline. Three
 * weighting schemes, three rebalance frequencies, one honest chart.
 */
export default function PortfolioPage() {
  const [markets, setMarkets] = useState<{ symbol: string; data: OHLCV[] }[]>([])
  const [windowIdx, setWindowIdx] = useState(2)
  const [strategy, setStrategy] = useState<Strategy>('riskparity')
  const [rebalanceIdx, setRebalanceIdx] = useState(1)
  const track = useGamificationStore((s) => s.track)

  useEffect(() => {
    let alive = true
    void Promise.all(
      INSTRUMENTS.map(async (i) => ({ symbol: i.symbol, data: (await loadCandles(i.symbol)).data }))
    ).then((all) => {
      if (alive) {
        setMarkets(all)
        track('portfolioRun')
      }
    })
    return () => {
      alive = false
    }
  }, [track])

  const model = useMemo(() => {
    if (markets.length === 0) return null

    const aligned = alignSeries(markets)
    const returns = returnsOf(aligned)

    // Window selection: keep the trailing N periods.
    const limit = Math.min(
      aligned[0].closes.length - 2,
      WINDOWS[windowIdx].hours + 1
    )
    const slice = limit >= 10 ? limit : aligned[0].closes.length - 2
    const from = aligned[0].closes.length - 1 - slice
    const windowed = aligned.map((m) => ({
      symbol: m.symbol,
      times: m.times.slice(from),
      closes: m.closes.slice(from),
    }))
    const winReturns = returns.map((r) => r.slice(from))

    const cov = covarianceMatrix(winReturns)
    const corr = correlationMatrix(winReturns)
    const rebalanceEvery = REBALANCE[rebalanceIdx].candles

    const curves = STRATEGIES.map((s) => ({
      ...s,
      points: backtest(winReturns, weightsFor(s.id, cov), rebalanceEvery),
    }))

    const stats = STRATEGIES.map((s) => ({
      ...s,
      stats: statsOf(winReturns, weightsFor(s.id, cov), rebalanceEvery),
    }))

    return { windowed, cov, corr, curves, stats, winReturns }
  }, [markets, windowIdx, rebalanceIdx])

  if (!model) {
    return (
      <div className="journal-page">
        <div className="admin-empty">Loading market data…</div>
      </div>
    )
  }

  const chartData = model.curves[0].points.map((_, i) => {
    const row: Record<string, number> = { i }
    for (const c of model.curves) row[c.id] = c.points[i].equity - 1
    return row
  })

  const asOf = model.windowed[0].times[model.windowed[0].times.length - 1]

  return (
    <div className="journal-page">
      <header className="journal-head">
        <div>
          <h1>Portfolio backtest</h1>
          <p>
            Four markets on one timeline · through{' '}
            {new Date(asOf).toLocaleDateString('en-US', { month: 'short', year: 'numeric' })}
          </p>
        </div>
      </header>

      <section className="panel">
        <div className="panel-head">
          <span className="panel-head-title">
            <Icon name="briefcase" size={13} />
            Strategy
          </span>
        </div>

        <div className="portfolio-controls">
          <div className="seg-control">
            {STRATEGIES.map((s) => (
              <button
                key={s.id}
                className={`seg ${strategy === s.id ? 'seg-on' : ''}`}
                onClick={() => setStrategy(s.id)}
              >
                {s.label}
              </button>
            ))}
          </div>
          <div className="seg-control">
            {WINDOWS.map((w, i) => (
              <button
                key={w.label}
                className={`seg ${windowIdx === i ? 'seg-on' : ''}`}
                onClick={() => setWindowIdx(i)}
              >
                {w.label}
              </button>
            ))}
          </div>
          <div className="seg-control">
            {REBALANCE.map((r, i) => (
              <button
                key={r.label}
                className={`seg ${rebalanceIdx === i ? 'seg-on' : ''}`}
                onClick={() => setRebalanceIdx(i)}
              >
                {r.label}
              </button>
            ))}
          </div>
        </div>

        <p className="mc-note">{STRAT_COPY[strategy]}</p>
      </section>

      <section className="panel">
        <div className="panel-head">
          <span className="panel-head-title">Cumulative return</span>
          <span className="panel-head-meta">all three schemes, for reference</span>
        </div>
        <ResponsiveContainer width="100%" height={260}>
          <LineChart data={chartData} margin={{ top: 8, right: 8, left: -14, bottom: 0 }}>
            <CartesianGrid stroke="var(--border-color)" vertical={false} />
            <XAxis
              dataKey="i"
              tick={{ fill: 'var(--text-muted)', fontSize: 11 }}
              axisLine={{ stroke: 'var(--border-color)' }}
              tickLine={false}
              tickFormatter={(v) => {
                const i = Math.min(Number(v), chartData.length - 1)
                const t = model.windowed[0].times[i] ?? 0
                return new Date(t).toLocaleDateString('en-US', { month: 'short' })
              }}
            />
            <YAxis
              tick={{ fill: 'var(--text-muted)', fontSize: 11 }}
              axisLine={false}
              tickLine={false}
              tickFormatter={(v) => `${v >= 0 ? '+' : ''}${Math.round(v * 100)}%`}
            />
            <Tooltip
              contentStyle={{
                background: 'var(--bg-tertiary)',
                border: '1px solid var(--border-light)',
                borderRadius: 6,
                fontSize: 12,
              }}
              labelFormatter={(i) =>
                new Date(model.windowed[0].times[Math.min(Number(i), model.windowed[0].times.length - 1)] ?? 0).toLocaleDateString('en-US', {
                  month: 'short',
                  day: 'numeric',
                  year: 'numeric',
                })
              }
              formatter={(v, name) => [
                `${Number(v) >= 0 ? '+' : ''}${(Number(v) * 100).toFixed(1)}%`,
                String(name),
              ]}
            />
            {STRATEGIES.map((s) => (
              <Line
                key={s.id}
                type="monotone"
                dataKey={s.id}
                stroke={s.color}
                strokeWidth={s.id === strategy ? 2.2 : 1.4}
                strokeOpacity={s.id === strategy ? 1 : 0.45}
                dot={false}
                name={s.label}
                isAnimationActive={false}
              />
            ))}
          </LineChart>
        </ResponsiveContainer>
      </section>

      <div className="portfolio-stats">
        {model.stats.map((s) => (
          <div key={s.id} className={`portfolio-stat ${s.id === strategy ? 'on' : ''}`}>
            <div className="portfolio-stat-name" style={{ color: s.color }}>
              {s.label}
            </div>
            <div className="portfolio-stat-grid">
              <PortStat label="Total" value={formatPercent(s.stats.totalReturn)} />
              <PortStat label="Annualized" value={formatPercent(s.stats.annualized)} />
              <PortStat label="Vol" value={formatPercent(s.stats.vol)} />
              <PortStat label="Sharpe" value={s.stats.sharpe.toFixed(2)} />
              <PortStat label="Max DD" value={formatPercent(-s.stats.maxDrawdown)} />
            </div>
          </div>
        ))}
      </div>

      <div className="charts-row">
        <section className="panel">
          <div className="panel-head">
            <span className="panel-head-title">Correlation matrix</span>
            <span className="panel-head-meta">hourly returns, selected window</span>
          </div>
          <div
            className="corr-grid"
            style={{
              gridTemplateColumns: `70px repeat(${model.windowed.length}, 1fr)`,
            }}
          >
            <div className="corr-cell corner" />
            {model.windowed.map((m) => (
              <div key={m.symbol} className="corr-head mono">{m.symbol}</div>
            ))}
            {model.windowed.map((mRow, i) => (
              <div key={mRow.symbol} className="corr-row">
                <div className="corr-label mono">{mRow.symbol}</div>
                {model.windowed.map((_mCol, j) => {
                  const v = model.corr[i][j]
                  const abs = Math.abs(v)
                  const tint =
                    v >= 0
                      ? `rgba(63, 185, 80, ${(0.08 + abs * 0.55).toFixed(3)})`
                      : `rgba(229, 72, 77, ${(0.08 + abs * 0.55).toFixed(3)})`
                  return (
                    <div key={j} className="corr-cell mono" style={{ background: tint }}>
                      {v.toFixed(2)}
                    </div>
                  )
                })}
              </div>
            ))}
          </div>
        </section>

        <section className="panel">
          <div className="panel-head">
            <span className="panel-head-title">Current weights</span>
            <span className="panel-head-meta">{strategy}</span>
          </div>
          <div className="weight-list">
            {model.windowed.map((m, i) => {
              const w = weightsFor(strategy, model.cov)[i]
              return (
                <div key={m.symbol} className="weight-row">
                  <span className="weight-symbol mono">{m.symbol}</span>
                  <div className="breakdown-bar">
                    <div
                      className="breakdown-fill"
                      style={{
                        width: `${(w * 100).toFixed(1)}%`,
                        background: 'var(--accent-blue)',
                      }}
                    />
                  </div>
                  <span className="mono weight-value">{(w * 100).toFixed(1)}%</span>
                </div>
              )
            })}
          </div>
          <p className="mc-note">
            Min variance and risk parity are computed from the selected window's
            covariance — drag the window back to All and watch crypto's weight
            change.
          </p>
        </section>
      </div>
    </div>
  )
}

function PortStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="port-stat">
      <div className="port-stat-label">{label}</div>
      <div className="port-stat-value mono">{value}</div>
    </div>
  )
}
