/**
 * Datafeed adapter for TradingView's Advanced Charts library.
 *
 * This is the connective tissue between TradingView's chart and our data. It
 * implements the library's `IBasicDataFeed` interface, serving the same real
 * Dukascopy candles the rest of the app uses (src/data/loadCandles.ts).
 *
 * IMPORTANT: This file deliberately does NOT import the charting library, so it
 * compiles and ships whether or not you've obtained the library yet. The types
 * below are a minimal local mirror of the library's interface — when you drop
 * the library in, its own types are structurally compatible. See TRADINGVIEW.md
 * for the acquisition and wiring steps.
 */

import { loadCandles } from '../data/loadCandles'
import { INSTRUMENTS, instrumentOf } from '../data/instruments'

// --- Minimal mirror of the library's types (avoids importing the gated lib) ---

interface LibrarySymbolInfo {
  name: string
  full_name: string
  description: string
  type: string
  session: string
  timezone: string
  exchange: string
  listed_exchange: string
  format: 'price'
  pricescale: number
  minmov: number
  has_intraday: boolean
  supported_resolutions: string[]
  volume_precision: number
  data_status: string
}

interface Bar {
  time: number
  open: number
  high: number
  low: number
  close: number
  volume?: number
}

interface PeriodParams {
  from: number // seconds
  to: number // seconds
  firstDataRequest: boolean
  countBack?: number
}

// --------------------------------------------------------------------------

const SUPPORTED_RESOLUTIONS = ['60'] // we currently store hourly candles only

/**
 * `pricescale` is 10^decimals — how the library renders and snaps prices.
 * EURUSD (5 dp) -> 100000, USDJPY (3 dp) -> 1000, BTCUSD (2 dp) -> 100.
 */
function priceScale(symbol: string): number {
  return Math.pow(10, instrumentOf(symbol).decimals)
}

export function createDatafeed() {
  return {
    onReady(callback: (config: unknown) => void) {
      // Must be async per the library contract.
      setTimeout(
        () =>
          callback({
            supported_resolutions: SUPPORTED_RESOLUTIONS,
            supports_marks: false,
            supports_timescale_marks: false,
            supports_time: true,
          }),
        0
      )
    },

    searchSymbols(
      userInput: string,
      _exchange: string,
      _symbolType: string,
      onResult: (items: unknown[]) => void
    ) {
      const q = userInput.toUpperCase()
      onResult(
        INSTRUMENTS.filter((i) => i.symbol.includes(q)).map((i) => ({
          symbol: i.symbol,
          full_name: i.symbol,
          description: i.name,
          exchange: 'Dukascopy',
          type: 'forex',
        }))
      )
    },

    resolveSymbol(
      symbolName: string,
      onResolve: (info: LibrarySymbolInfo) => void,
      onError: (reason: string) => void
    ) {
      const inst = INSTRUMENTS.find((i) => i.symbol === symbolName)
      if (!inst) {
        setTimeout(() => onError(`unknown symbol: ${symbolName}`), 0)
        return
      }

      setTimeout(
        () =>
          onResolve({
            name: inst.symbol,
            full_name: inst.symbol,
            description: inst.name,
            type: 'forex',
            session: '24x7',
            timezone: 'Etc/UTC',
            exchange: 'Dukascopy',
            listed_exchange: 'Dukascopy',
            format: 'price',
            pricescale: priceScale(inst.symbol),
            minmov: 1,
            has_intraday: true,
            supported_resolutions: SUPPORTED_RESOLUTIONS,
            volume_precision: 2,
            data_status: 'endofday',
          }),
        0
      )
    },

    async getBars(
      symbolInfo: LibrarySymbolInfo,
      _resolution: string,
      periodParams: PeriodParams,
      onResult: (bars: Bar[], meta: { noData: boolean }) => void,
      onError: (reason: string) => void
    ) {
      try {
        const { data } = await loadCandles(symbolInfo.name)
        const fromMs = periodParams.from * 1000
        const toMs = periodParams.to * 1000

        const bars: Bar[] = data
          .filter((c) => c.time >= fromMs && c.time < toMs)
          .map((c) => ({
            time: c.time, // library expects milliseconds
            open: c.open,
            high: c.high,
            low: c.low,
            close: c.close,
            volume: c.volume,
          }))

        onResult(bars, { noData: bars.length === 0 })
      } catch (err) {
        onError(err instanceof Error ? err.message : 'getBars failed')
      }
    },

    // We serve static historical data, so there's no realtime stream to wire.
    // These exist to satisfy the interface; when you add a live feed, push new
    // bars through the stored callback here.
    subscribeBars() {},
    unsubscribeBars() {},
  }
}
