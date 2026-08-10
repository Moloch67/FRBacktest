/**
 * The instruments the app knows about.
 *
 * `dukascopyId` is the symbol dukascopy-node expects (see scripts/fetch-data.mjs).
 * `pip` and `decimals` were previously scattered as magic numbers in the trade
 * panel and chart; they live here now so a new instrument is one entry.
 */
export interface Instrument {
  symbol: string
  name: string
  dukascopyId: string
  decimals: number
  pip: number
  /** Rough starting price for the synthetic fallback before real data loads. */
  fallbackPrice: number
}

export const INSTRUMENTS: Instrument[] = [
  { symbol: 'EURUSD', name: 'Euro / US Dollar',        dukascopyId: 'eurusd', decimals: 5, pip: 0.0001, fallbackPrice: 1.08 },
  { symbol: 'GBPUSD', name: 'British Pound / US Dollar', dukascopyId: 'gbpusd', decimals: 5, pip: 0.0001, fallbackPrice: 1.26 },
  { symbol: 'USDJPY', name: 'US Dollar / Japanese Yen',  dukascopyId: 'usdjpy', decimals: 3, pip: 0.01,   fallbackPrice: 148 },
  { symbol: 'BTCUSD', name: 'Bitcoin / US Dollar',       dukascopyId: 'btcusd', decimals: 2, pip: 1,      fallbackPrice: 42000 },
]

export function instrumentOf(symbol: string): Instrument {
  return INSTRUMENTS.find((i) => i.symbol === symbol) ?? INSTRUMENTS[0]
}

export function pipSizeOf(symbol: string): number {
  return instrumentOf(symbol).pip
}
