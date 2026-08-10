import { create } from 'zustand'
import type { Market } from '../types'
import { INSTRUMENTS, instrumentOf } from '../data/instruments'
import { loadCandles } from '../data/loadCandles'
import { useReplayStore } from './replayStore'

interface MarketStore {
  selectedSymbol: string
  market: Market
  /** True while candles are being fetched. */
  loading: boolean
  /** False when showing synthetic fallback because real data isn't downloaded. */
  isRealData: boolean
  setSymbol: (symbol: string) => Promise<void>
  init: () => Promise<void>
}

function emptyMarket(symbol: string): Market {
  return { symbol, name: instrumentOf(symbol).name, data: [] }
}

const DEFAULT_SYMBOL = INSTRUMENTS[0].symbol

export const useMarketStore = create<MarketStore>((set, get) => ({
  selectedSymbol: DEFAULT_SYMBOL,
  market: emptyMarket(DEFAULT_SYMBOL),
  loading: true,
  isRealData: false,

  setSymbol: async (symbol) => {
    if (symbol === get().selectedSymbol && get().market.data.length > 0) return

    set({ selectedSymbol: symbol, loading: true })
    const { data, real } = await loadCandles(symbol)

    // A late-arriving fetch for a symbol the user already switched away from
    // must not clobber the current one.
    if (get().selectedSymbol !== symbol) return

    set({
      market: { symbol, name: instrumentOf(symbol).name, data },
      loading: false,
      isRealData: real,
    })
    // New series -> start the replay from a clean position within it.
    useReplayStore.getState().reset()
  },

  init: () => get().setSymbol(get().selectedSymbol),
}))
