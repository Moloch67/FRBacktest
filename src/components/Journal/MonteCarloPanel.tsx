import { useMemo, useState } from 'react'
import {
  Area,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { curveBands, runMonteCarlo } from '../../utils/monteCarlo'
import type { JournalEntry } from '../../types/journal'

const TRADE_COUNTS = [50, 100, 250, 500]
const RUNS = 2000

interface Props {
  entries: JournalEntry[]
}

/**
 * Projects the trader's own R distribution forward. Deliberately shows the
 * downside percentiles as prominently as the median -- the point is to make
 * the variance legible, not to promise a number.
 */
export default function MonteCarloPanel({ entries }: Props) {
  const [trades, setTrades] = useState(100)
  const [risk, setRisk] = useState(1)
  const [seed, setSeed] = useState(0)

  const samples = useMemo(
    () =>
      entries
        .map((e) => e.r_multiple)
        .filter((r): r is number => r != null && Number.isFinite(r)),
    [entries]
  )

  const result = useMemo(
    // `seed` is unused by the maths -- it's here so "Run again" produces a
    // fresh set of paths rather than a cached memo.
    () => {
      void seed
      return runMonteCarlo({ samples, trades, runs: RUNS, riskPerTrade: risk })
    },
    [samples, trades, risk, seed]
  )

  const bands = useMemo(() => (result ? curveBands(result.curves) : []), [result])

  if (samples.length < 2) {
    return (
      <section className="panel">
        <div className="panel-head">
          <span className="panel-head-title">Monte Carlo</span>
        </div>
        <p className="mc-empty">
          Needs at least two trades with a stop loss set — R multiples are what
          gets resampled. Place a few trades with an SL and come back.
        </p>
      </section>
    )
  }

  const positive = (result?.median ?? 0) >= 0

  return (
    <section className="panel mc">
      <div className="panel-head">
        <span className="panel-head-title">Monte Carlo</span>
        <span className="panel-head-meta">
          {RUNS.toLocaleString()} runs · resampled from {samples.length} trades
        </span>
      </div>

      <p className="mc-explain">
        Your {samples.length} results, reshuffled and replayed {RUNS.toLocaleString()}{' '}
        times. Same edge, different order — this is the spread of outcomes that
        edge can produce.
      </p>

      <div className="mc-controls">
        <div className="seg-control">
          {TRADE_COUNTS.map((n) => (
            <button
              key={n}
              className={`seg ${trades === n ? 'seg-on' : ''}`}
              onClick={() => setTrades(n)}
            >
              {n}
            </button>
          ))}
        </div>

        <label className="mc-risk">
          <span>Risk / trade</span>
          <input
            type="range"
            min={0.25}
            max={5}
            step={0.25}
            value={risk}
            onChange={(e) => setRisk(parseFloat(e.target.value))}
            className="progress-slider"
          />
          <span className="mono mc-risk-value">{risk.toFixed(2)}%</span>
        </label>

        <button className="btn-secondary" onClick={() => setSeed((s) => s + 1)}>
          Run again
        </button>
      </div>

      <ResponsiveContainer width="100%" height={250}>
        <ComposedChart data={bands} margin={{ top: 8, right: 8, left: -14, bottom: 0 }}>
          <defs>
            <linearGradient id="mcOuter" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--accent-blue)" stopOpacity={0.16} />
              <stop offset="100%" stopColor="var(--accent-blue)" stopOpacity={0.03} />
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
            tickFormatter={(v) => `${v > 0 ? '+' : ''}${Math.round(v)}%`}
          />
          <Tooltip
            contentStyle={{
              background: 'var(--bg-tertiary)',
              border: '1px solid var(--border-light)',
              borderRadius: 6,
              fontSize: 12,
            }}
            labelFormatter={(i) => `After ${i} trades`}
            formatter={(v, name) => [
              `${Number(v) >= 0 ? '+' : ''}${Number(v).toFixed(1)}%`,
              String(name),
            ]}
          />
          <Area
            dataKey="p95"
            stroke="none"
            fill="url(#mcOuter)"
            name="95th pct"
            isAnimationActive={false}
          />
          <Area
            dataKey="p5"
            stroke="none"
            fill="var(--bg-card)"
            name="5th pct"
            isAnimationActive={false}
          />
          <Line
            dataKey="median"
            stroke="var(--accent-blue)"
            strokeWidth={2}
            dot={false}
            name="Median"
            isAnimationActive={false}
          />
        </ComposedChart>
      </ResponsiveContainer>

      {result && (
        <>
          <div className="mc-stats">
            <McStat
              label="Median outcome"
              value={`${result.median >= 0 ? '+' : ''}${result.median.toFixed(1)}%`}
              tone={positive ? 'good' : 'bad'}
            />
            <McStat
              label="Bad case (5th)"
              value={`${result.p5 >= 0 ? '+' : ''}${result.p5.toFixed(1)}%`}
              tone="bad"
            />
            <McStat
              label="Good case (95th)"
              value={`${result.p95 >= 0 ? '+' : ''}${result.p95.toFixed(1)}%`}
              tone="good"
            />
            <McStat
              label="Runs in profit"
              value={`${result.profitableRuns.toFixed(0)}%`}
              tone={result.profitableRuns >= 50 ? 'good' : 'bad'}
            />
            <McStat
              label="Typical max DD"
              value={`−${result.medianDrawdown.toFixed(1)}%`}
              tone="bad"
            />
            <McStat
              label="Lost half"
              value={`${result.ruinRuns.toFixed(1)}%`}
              tone={result.ruinRuns > 5 ? 'bad' : 'good'}
            />
          </div>

          <p className="mc-note">
            {result.ruinRuns > 5 ? (
              <>
                <strong>{result.ruinRuns.toFixed(1)}% of runs lost half the
                account</strong> at {risk.toFixed(2)}% risk per trade. Drag the
                risk slider down and watch that number — position size, not the
                edge, is what's driving it.
              </>
            ) : (
              <>
                Based on a small sample, so treat it as a shape rather than a
                forecast. The gap between the 5th and 95th percentile is the
                variance you have to be able to sit through.
              </>
            )}
          </p>
        </>
      )}
    </section>
  )
}

function McStat({
  label,
  value,
  tone,
}: {
  label: string
  value: string
  tone: 'good' | 'bad'
}) {
  return (
    <div className="mc-stat">
      <div className="mc-stat-label">{label}</div>
      <div className={`mc-stat-value mono ${tone}`}>{value}</div>
    </div>
  )
}
