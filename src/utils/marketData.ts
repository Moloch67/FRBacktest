import type { OHLCV } from '../types'

function mulberry32(a: number): () => number {
  return () => {
    a |= 0; a = a + 0x6D2B79F5 | 0
    const t = Math.imul(a ^ a >>> 15, 1 | a)
    const t2 = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t
    return ((t2 ^ t2 >>> 14) >>> 0) / 4294967296
  }
}

export function generateOHLCV(
  basePrice: number,
  count: number,
  startTime: number,
  timeframeMs: number,
  seed: number
): OHLCV[] {
  const rng = mulberry32(seed)
  const candles: OHLCV[] = []
  let price = basePrice
  let trend = 0

  for (let i = 0; i < count; i++) {
    trend += (rng() - 0.5) * 0.002
    trend = Math.max(-0.003, Math.min(0.003, trend))
    if (rng() < 0.02) trend += (rng() - 0.5) * 0.01

    const change = trend + (rng() - 0.5) * 0.006
    const open = price
    const close = open * (1 + change)
    const volatility = Math.abs(change) + 0.001 + rng() * 0.003
    const high = Math.max(open, close) * (1 + rng() * volatility * 2)
    const low = Math.min(open, close) * (1 - rng() * volatility * 2)
    const volume = Math.floor(1000 + rng() * 50000)

    candles.push({
      time: startTime + i * timeframeMs,
      open: Math.round(open * 100) / 100,
      high: Math.round(high * 100) / 100,
      low: Math.round(low * 100) / 100,
      close: Math.round(close * 100) / 100,
      volume,
    })
    price = close
  }
  return candles
}
