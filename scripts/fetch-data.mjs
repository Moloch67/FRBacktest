/**
 * Downloads real historical candles from Dukascopy and writes them where the
 * app can fetch them at runtime (public/data/<SYMBOL>-<tf>.json).
 *
 * Dukascopy publishes this data free; dukascopy-node just wraps their servers.
 * It runs in Node, never the browser, so this is a one-off (or cron) job you
 * run when you want to refresh the data — the app itself only reads the JSON.
 *
 * Usage:
 *   node scripts/fetch-data.mjs                     # all instruments, default range
 *   node scripts/fetch-data.mjs eurusd gbpusd       # just these
 *   FROM=2020-01-01 TO=2024-01-01 node scripts/fetch-data.mjs
 *
 * Keep the instrument list here in sync with src/data/instruments.ts.
 */

import { getHistoricalRates } from 'dukascopy-node'
import { mkdir, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

const __dirname = dirname(fileURLToPath(import.meta.url))
const OUT_DIR = join(__dirname, '..', 'public', 'data')

// symbol (as the app knows it) -> dukascopy instrument id
const INSTRUMENTS = {
  EURUSD: 'eurusd',
  GBPUSD: 'gbpusd',
  USDJPY: 'usdjpy',
  BTCUSD: 'btcusd',
}

const TIMEFRAME = 'h1' // hourly; dukascopy also supports m1, m5, m15, m30, h4, d1
const FROM = new Date(process.env.FROM ?? '2021-01-01')
const TO = new Date(process.env.TO ?? new Date().toISOString().slice(0, 10))

const requested = process.argv.slice(2).map((s) => s.toUpperCase())
const symbols = requested.length
  ? requested.filter((s) => INSTRUMENTS[s])
  : Object.keys(INSTRUMENTS)

if (symbols.length === 0) {
  console.error('No known instruments requested. Known:', Object.keys(INSTRUMENTS).join(', '))
  process.exit(1)
}

await mkdir(OUT_DIR, { recursive: true })

for (const symbol of symbols) {
  const id = INSTRUMENTS[symbol]
  process.stdout.write(`Fetching ${symbol} (${id}) ${TIMEFRAME} ${FROM.toISOString().slice(0, 10)} → ${TO.toISOString().slice(0, 10)} … `)

  try {
    const rows = await getHistoricalRates({
      instrument: id,
      dates: { from: FROM, to: TO },
      timeframe: TIMEFRAME,
      format: 'json',
      // Dukascopy prices weekend gaps oddly for FX; skip flat/empty bars.
      ignoreFlats: true,
    })

    // Normalise to the app's OHLCV shape: time in ms, numeric fields.
    const candles = rows
      .map((r) => ({
        time: r.timestamp,
        open: r.open,
        high: r.high,
        low: r.low,
        close: r.close,
        volume: r.volume ?? 0,
      }))
      .filter((c) => Number.isFinite(c.open) && c.time > 0)
      .sort((a, b) => a.time - b.time)

    const file = join(OUT_DIR, `${symbol}-${TIMEFRAME}.json`)
    await writeFile(file, JSON.stringify(candles))
    console.log(`${candles.length} candles → ${file.replace(process.cwd() + '/', '')}`)
  } catch (err) {
    console.log('FAILED')
    console.error(`  ${symbol}: ${err?.message ?? err}`)
  }
}

console.log('\nDone. Rebuild or reload the app to pick up the new data.')
