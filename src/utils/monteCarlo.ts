/**
 * Monte Carlo simulation over a trader's own R-multiple distribution.
 *
 * The question it answers: "if my edge is real and I keep taking these trades,
 * what does the next N look like?" Resampling the actual results (bootstrap)
 * rather than assuming a normal distribution, because trade returns are fat
 * tailed and skewed -- a normal fit would badly understate drawdowns.
 *
 * Everything is in R, so it's independent of position size.
 */

export interface MonteCarloInput {
  /** Observed R multiples, one per closed trade. */
  samples: number[]
  trades: number
  runs: number
  /** Percent of the account risked per trade, for the equity translation. */
  riskPerTrade: number
}

export interface MonteCarloResult {
  /** Equity curves in percent of starting capital, for the fan chart. */
  curves: number[][]
  /** Final return percentages, sorted ascending. */
  finals: number[]
  /** Worst peak-to-trough drawdown of each run, as a positive percentage. */
  drawdowns: number[]

  median: number
  p5: number
  p25: number
  p75: number
  p95: number

  medianDrawdown: number
  worstDrawdown: number

  /** Share of runs ending above break-even. */
  profitableRuns: number
  /** Share of runs that at some point lost half the account. */
  ruinRuns: number
}

function percentile(sorted: number[], p: number): number {
  if (sorted.length === 0) return 0
  const i = (sorted.length - 1) * p
  const lo = Math.floor(i)
  const hi = Math.ceil(i)
  if (lo === hi) return sorted[lo]
  return sorted[lo] + (sorted[hi] - sorted[lo]) * (i - lo)
}

export function runMonteCarlo({
  samples,
  trades,
  runs,
  riskPerTrade,
}: MonteCarloInput): MonteCarloResult | null {
  if (samples.length < 2) return null

  const curves: number[][] = []
  const finals: number[] = []
  const drawdowns: number[] = []
  let ruin = 0

  // Only a handful of curves get drawn; keeping them all would be wasted work.
  const keep = Math.min(runs, 60)
  const keepEvery = Math.max(1, Math.floor(runs / keep))

  for (let r = 0; r < runs; r++) {
    // Compounding: risk is a percentage of current equity, which is how people
    // actually size. Additive would flatter the good runs and hide the bad.
    let equity = 100
    let peak = 100
    let maxDd = 0
    const curve: number[] = [100]

    for (let t = 0; t < trades; t++) {
      const R = samples[(Math.random() * samples.length) | 0]
      equity *= 1 + (riskPerTrade / 100) * R
      if (equity < 0) equity = 0

      peak = Math.max(peak, equity)
      const dd = ((peak - equity) / peak) * 100
      maxDd = Math.max(maxDd, dd)

      curve.push(equity)
    }

    if (maxDd >= 50) ruin++
    finals.push(equity - 100)
    drawdowns.push(maxDd)
    if (r % keepEvery === 0 && curves.length < keep) curves.push(curve)
  }

  const sortedFinals = [...finals].sort((a, b) => a - b)
  const sortedDd = [...drawdowns].sort((a, b) => a - b)

  return {
    curves,
    finals: sortedFinals,
    drawdowns: sortedDd,

    median: percentile(sortedFinals, 0.5),
    p5: percentile(sortedFinals, 0.05),
    p25: percentile(sortedFinals, 0.25),
    p75: percentile(sortedFinals, 0.75),
    p95: percentile(sortedFinals, 0.95),

    medianDrawdown: percentile(sortedDd, 0.5),
    worstDrawdown: sortedDd[sortedDd.length - 1] ?? 0,

    profitableRuns: (finals.filter((f) => f > 0).length / runs) * 100,
    ruinRuns: (ruin / runs) * 100,
  }
}

/**
 * Percentile bands across the kept curves, for a fan chart. Each band is
 * computed per trade index, so the shading widens as uncertainty compounds.
 */
export function curveBands(curves: number[][]) {
  if (curves.length === 0) return []
  const steps = curves[0].length

  return Array.from({ length: steps }, (_, i) => {
    const col = curves.map((c) => c[i]).sort((a, b) => a - b)
    return {
      i,
      p5: percentile(col, 0.05) - 100,
      p25: percentile(col, 0.25) - 100,
      median: percentile(col, 0.5) - 100,
      p75: percentile(col, 0.75) - 100,
      p95: percentile(col, 0.95) - 100,
    }
  })
}
