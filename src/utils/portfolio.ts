import type { OHLCV } from '../types'

/**
 * Multi-asset portfolio backtest: mean-variance / risk-parity weights computed
 * from the correlation of the four markets, then replayed over the chosen
 * window with optional rebalancing. Numbers are honest -- hourly candles,
 * zero costs, no fancy risk model -- which is exactly how the platform should
 * frame it.
 */

export interface AlignedMarket {
  symbol: string
  times: number[]
  closes: number[]
}

/** Keep only timestamps every market has data for. */
export function alignSeries(
  markets: { symbol: string; data: OHLCV[] }[]
): AlignedMarket[] {
  const byTime = new Map<number, Record<string, number>>()
  const lens = new Map<string, number>()

  for (const m of markets) {
    lens.set(m.symbol, m.data.length)
    for (const c of m.data) {
      const row = byTime.get(c.time) ?? {}
      row[m.symbol] = c.close
      byTime.set(c.time, row)
    }
  }

  const times = [...byTime.keys()].filter((t) => {
    const row = byTime.get(t)!
    return markets.every((m) => row[m.symbol] != null)
  })
  times.sort((a, b) => a - b)

  return markets.map((m) => ({
    symbol: m.symbol,
    times,
    closes: times.map((t) => byTime.get(t)![m.symbol]),
  }))
}

/** Simple percentage returns per period for every asset. */
export function returnsOf(markets: AlignedMarket[]): number[][] {
  return markets.map((m) => {
    const out: number[] = new Array(m.closes.length).fill(0)
    for (let i = 1; i < m.closes.length; i++) {
      const prev = m.closes[i - 1]
      out[i] = prev > 0 ? m.closes[i] / prev - 1 : 0
    }
    return out
  })
}

function mean(arr: number[]): number {
  if (arr.length === 0) return 0
  return arr.reduce((s, v) => s + v, 0) / arr.length
}

/** Sample covariance between two return series. */
function covariance(a: number[], b: number[]): number {
  const n = Math.min(a.length, b.length)
  if (n < 2) return 0
  const ma = mean(a)
  const mb = mean(b)
  let s = 0
  for (let i = 0; i < n; i++) s += (a[i] - ma) * (b[i] - mb)
  return s / (n - 1)
}

export function covarianceMatrix(returns: number[][]): number[][] {
  return returns.map((rowA) => returns.map((rowB) => covariance(rowA, rowB)))
}

/** Pearson correlation matrix, for the heatmap. */
export function correlationMatrix(returns: number[][]): number[][] {
  const cov = covarianceMatrix(returns)
  return cov.map((row, i) =>
    row.map((v, j) => {
      const d = Math.sqrt(cov[i][i] * cov[j][j])
      return d > 0 ? v / d : 0
    })
  )
}

/** Gauss-Jordan inverse for small matrices (assets are ~4, so fine). */
function inverse(mat: number[][]): number[][] {
  const n = mat.length
  const a = mat.map((row, i) => [...row, ...Array.from({ length: n }, (_, j) => (i === j ? 1 : 0))])

  for (let col = 0; col < n; col++) {
    let pivot = col
    for (let r = col + 1; r < n; r++) if (Math.abs(a[r][col]) > Math.abs(a[pivot][col])) pivot = r
    if (Math.abs(a[pivot][col]) < 1e-12) continue
    ;[a[col], a[pivot]] = [a[pivot], a[col]]
    const scale = a[col][col]
    for (let c = 0; c < 2 * n; c++) a[col][c] /= scale
    for (let r = 0; r < n; r++) {
      if (r === col) continue
      const factor = a[r][col]
      if (factor === 0) continue
      for (let c = 0; c < 2 * n; c++) a[r][c] -= factor * a[col][c]
    }
  }

  return a.map((row) => row.slice(n))
}

function normalize(w: number[]): number[] {
  const total = w.reduce((s, v) => s + v, 0)
  return total > 0 ? w.map((v) => v / total) : w.map(() => 1 / w.length)
}

/** Classic global minimum-variance portfolio. */
export function minVarianceWeights(cov: number[][]): number[] {
  const inv = inverse(cov)
  const ones = inv.map(() => 1)
  const num = inv.map((row) => row.reduce((s, v) => s + v, 0))
  const den = ones.reduce((s, v) => s + v, 0)
  return normalize(den > 0 ? num.map((v) => v / den) : num)
}

export function equalWeights(n: number): number[] {
  return new Array(n).fill(1 / n)
}

/**
 * Approximate risk parity by coordinate descent on log weights: equalise each
 * asset's contribution to portfolio variance. Iterates a bounded number of
 * times; good enough for a four-asset tool.
 */
export function riskParityWeights(cov: number[][], iterations = 200): number[] {
  const n = cov.length
  let w = equalWeights(n)

  for (let iter = 0; iter < iterations; iter++) {
    const contributions = w.map((wi, i) => wi * cov[i].reduce((s, cv, j) => s + cv * w[j], 0))
    const sumContrib = contributions.reduce((s, v) => s + v, 0)
    if (sumContrib <= 0) break

    const next = w.map((_, i) => w[i] * (1 / n / (contributions[i] / sumContrib)))
    const maxDelta = Math.max(...next.map((v, i) => Math.abs(v - w[i])))
    w = normalize(next)
    if (maxDelta < 1e-8) break
  }

  return w
}

export type Strategy = 'equal' | 'minvar' | 'riskparity'

export function weightsFor(strategy: Strategy, cov: number[][]): number[] {
  if (strategy === 'minvar') return minVarianceWeights(cov)
  if (strategy === 'riskparity') return riskParityWeights(cov)
  return equalWeights(cov.length)
}

export interface BacktestPoint {
  i: number
  equity: number
}

/**
 * Buy-and-hold with periodic rebalancing back to the target weights. Returns
 * the cumulative equity index (1 = start).
 */
export function backtest(
  returns: number[][],
  weights: number[],
  rebalanceEvery: number
): BacktestPoint[] {
  const periods = returns[0].length
  const out: BacktestPoint[] = []
  let equity = 1
  let held: number[] = weights.slice()
  out.push({ i: 0, equity })

  for (let t = 1; t < periods; t++) {
    const row = returns.map((r) => r[t])
    let ret = 0
    for (let a = 0; a < held.length; a++) ret += held[a] * row[a]
    equity *= 1 + ret
    // After a rebalance the held weights equal the target again; the drift is
    // what shows up as the difference.
    if (rebalanceEvery > 0 && t % rebalanceEvery === 0) held = weights.slice()
    out.push({ i: t, equity })
  }
  return out
}

const PERIODS_PER_YEAR = 24 * 365

export interface StrategyStats {
  totalReturn: number
  annualized: number
  vol: number
  sharpe: number
  maxDrawdown: number
  weights: number[]
}

export function statsOf(
  returns: number[][],
  weights: number[],
  rebalanceEvery: number,
  periodsPerYear = PERIODS_PER_YEAR
): StrategyStats {
  const curve = backtest(returns, weights, rebalanceEvery)
  const totalReturn = curve[curve.length - 1].equity - 1
  const years = curve.length / periodsPerYear

  const periodReturns: number[] = []
  for (let t = 1; t < curve.length; t++) {
    periodReturns.push(curve[t].equity / curve[t - 1].equity - 1)
  }
  const mu = mean(periodReturns)
  let variance = 0
  for (const r of periodReturns) variance += (r - mu) ** 2
  variance /= Math.max(1, periodReturns.length - 1)
  const vol = Math.sqrt(variance * periodsPerYear)
  const annualized = years > 0 ? Math.pow(1 + totalReturn, 1 / years) - 1 : 0
  const sharpe = vol > 0 ? annualized / vol : 0

  let peak = 1
  let maxDd = 0
  for (const p of curve) {
    peak = Math.max(peak, p.equity)
    maxDd = Math.max(maxDd, (peak - p.equity) / peak)
  }

  return { totalReturn, annualized, vol, sharpe, maxDrawdown: maxDd, weights }
}
