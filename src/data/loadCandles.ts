import type { OHLCV } from '../types'
import { instrumentOf } from './instruments'
import { generateOHLCV } from '../utils/marketData'

const TIMEFRAME = 'h1'

export interface LoadResult {
  data: OHLCV[]
  /** False when the download hasn't been run for this symbol and we fell back. */
  real: boolean
}

// One resolve per symbol per session; the JSON is static, so there's no reason
// to re-request it when switching back and forth.
const cache = new Map<string, LoadResult>()

/**
 * Loads real Dukascopy candles from /data if they've been downloaded, otherwise
 * falls back to the synthetic generator so every symbol always renders.
 *
 * The static files are produced by scripts/fetch-data.mjs.
 */
export async function loadCandles(symbol: string): Promise<LoadResult> {
  const cached = cache.get(symbol)
  if (cached) return cached

  const result = await fetchReal(symbol).catch(() => null) ?? {
    data: syntheticFor(symbol),
    real: false,
  }
  cache.set(symbol, result)
  return result
}

async function fetchReal(symbol: string): Promise<LoadResult | null> {
  const res = await fetch(`${import.meta.env.BASE_URL}data/${symbol}-${TIMEFRAME}.json`)
  // A missing file is rewritten to index.html on static hosts, so a non-JSON
  // content type means "not downloaded", not a real error.
  const type = res.headers.get('content-type') ?? ''
  if (!res.ok || !type.includes('json')) return null

  const data = (await res.json()) as OHLCV[]
  if (!Array.isArray(data) || data.length === 0) return null
  return { data, real: true }
}

function syntheticFor(symbol: string): OHLCV[] {
  const inst = instrumentOf(symbol)
  const seed = [...symbol].reduce((s, c) => s + c.charCodeAt(0), 0)
  return generateOHLCV(inst.fallbackPrice, 10_000, Date.UTC(2021, 0, 1), 3_600_000, seed)
}
