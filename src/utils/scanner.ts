import type { OHLCV } from '../types'

/**
 * Technical signal evaluation over real candle data. The scanner is honest
 * about what it does: a handful of textbook indicators computed the standard
 * way, no curve-fitting. Signals are directional labels, not trade calls.
 */

export interface Signal {
  trend: 'long' | 'short' | 'neutral'
  momentum: 'overbought' | 'oversold' | 'neutral'
  breakout: 'above' | 'below' | 'neutral'
  volatility: 'expanding' | 'contracting' | 'neutral'
  bias: 'long' | 'short' | 'neutral'
  /** Sum of the directional votes, for ranking. */
  score: number
  /** The price that would be the level for a breakout trade. */
  lastClose: number
}

function sma(values: number[], period: number): number[] {
  const out: number[] = new Array(values.length).fill(NaN)
  let sum = 0
  for (let i = 0; i < values.length; i++) {
    sum += values[i]
    if (i >= period) sum -= values[i - period]
    if (i >= period - 1) out[i] = sum / period
  }
  return out
}

function ema(values: number[], period: number): number[] {
  const out: number[] = new Array(values.length).fill(NaN)
  const k = 2 / (period + 1)
  let prev = NaN
  for (let i = 0; i < values.length; i++) {
    if (Number.isNaN(prev)) prev = values[i]
    else prev = values[i] * k + prev * (1 - k)
    if (i >= period - 1) out[i] = prev
  }
  return out
}

function rsi(closes: number[], period = 14): number[] {
  const out: number[] = new Array(closes.length).fill(NaN)
  let gain = 0
  let loss = 0
  for (let i = 1; i < closes.length; i++) {
    const diff = closes[i] - closes[i - 1]
    if (diff > 0) gain += diff
    else loss -= diff
    if (i === period) {
      out[i] = 100 - 100 / (1 + gain / loss)
    } else if (i > period) {
      gain = (gain * (period - 1) + Math.max(0, diff)) / period
      loss = (loss * (period - 1) + Math.max(0, -diff)) / period
      out[i] = loss === 0 ? 100 : 100 - 100 / (1 + gain / loss)
    }
  }
  return out
}

function atr(candles: OHLCV[], period = 14): number[] {
  const out: number[] = new Array(candles.length).fill(NaN)
  let prev = 0
  for (let i = 1; i < candles.length; i++) {
    const c = candles[i]
    const p = candles[i - 1]
    const tr = Math.max(c.high - c.low, Math.abs(c.high - p.close), Math.abs(c.low - p.close))
    if (i === period) prev = tr
    else if (i > period) prev = (prev * (period - 1) + tr) / period
    if (i >= period) out[i] = prev
  }
  return out
}

function pctAbove(price: number, ref: number): number {
  return ref > 0 ? (price - ref) / ref : 0
}

/** Evaluates the signal at `index` using history up to and including it. */
export function evaluateSignal(data: OHLCV[], index: number): Signal {
  const slice = data.slice(0, index + 1)
  const closes = slice.map((d) => d.close)
  const last = slice[slice.length - 1]
  if (!last || slice.length < 60) {
    return {
      trend: 'neutral', momentum: 'neutral', breakout: 'neutral',
      volatility: 'neutral', bias: 'neutral', score: 0, lastClose: 0,
    }
  }

  const ema20 = ema(closes, 20)
  const ema50 = ema(closes, 50)
  const e20 = ema20[ema20.length - 1]
  const e50 = ema50[ema50.length - 1]
  const trend =
    pctAbove(e20, e50) > 0.0005 ? 'long' : pctAbove(e20, e50) < -0.0005 ? 'short' : 'neutral'

  const r = rsi(closes)
  const rsiNow = r[r.length - 1]
  const momentum = rsiNow > 65 ? 'overbought' : rsiNow < 35 ? 'oversold' : 'neutral'

  const lookback = slice.slice(0, -1)
  const hi = Math.max(...lookback.map((d) => d.high))
  const lo = Math.min(...lookback.map((d) => d.low))
  const breakout =
    last.close > hi ? 'above' : last.close < lo ? 'below' : 'neutral'

  const atrs = atr(slice)
  const atrNow = atrs[atrs.length - 1]
  const atrBaseline = sma(atrs.filter((v) => !Number.isNaN(v)).slice(-100), 20)
  const base = atrBaseline[atrBaseline.length - 1] ?? 0
  const volatility =
    base > 0 && atrNow > base * 1.3 ? 'expanding' : base > 0 && atrNow < base * 0.7 ? 'contracting' : 'neutral'

  // Trend is the anchor; breakout confirms. Momentum/volatility inform.
  let score = 0
  if (trend === 'long') score += 2
  if (trend === 'short') score -= 2
  if (breakout === 'above') score += 1
  if (breakout === 'below') score -= 1
  if (momentum === 'oversold' && trend !== 'short') score += 0.5
  if (momentum === 'overbought' && trend !== 'long') score -= 0.5

  const bias = score >= 1 ? 'long' : score <= -1 ? 'short' : 'neutral'

  return { trend, momentum, breakout, volatility, bias, score, lastClose: last.close }
}

/** "As of" a date, is this a long, short, or neutral market? */
export function biasAt(data: OHLCV[], index: number): Signal['bias'] {
  return evaluateSignal(data, index).bias
}
