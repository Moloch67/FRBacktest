import { create } from 'zustand'
import type { Trade } from '../types'
import { useGamificationStore } from './gamificationStore'

interface TradeStore {
  trades: Trade[]
  openTrades: Trade[]
  closedTrades: Trade[]
  addTrade: (trade: Omit<Trade, 'id'>) => void
  closeTrade: (id: string, exitPrice: number, exitTime: number, duration: number) => void
  clearTrades: () => void
  loadTrades: (trades: Trade[]) => void
  updateSLTP: (id: string, stopLoss: number, takeProfit: number) => void
}

export const useTradeStore = create<TradeStore>((set) => ({
  trades: [],
  openTrades: [],
  closedTrades: [],

  addTrade: (trade) => {
    // A UUID rather than a counter: this id becomes the journal's
    // client_trade_id, which must stay unique across sessions and reloads.
    const id = crypto.randomUUID()
    const newTrade: Trade = { ...trade, id }
    useGamificationStore.getState().track('tradePlaced')
    set((s) => ({
      trades: [...s.trades, newTrade],
      openTrades: [...s.openTrades, newTrade],
    }))
  },

  closeTrade: (id, exitPrice, exitTime, duration) => {
    set((s) => {
      const updated = s.trades.map((t) =>
        t.id === id
          ? {
              ...t,
              status: 'closed' as const,
              exitPrice,
              exitTime,
              duration,
              pnl: t.type === 'long'
                ? (exitPrice - t.entryPrice) * t.quantity
                : (t.entryPrice - exitPrice) * t.quantity,
            }
          : t
      )
      const closedTrade = updated.find((t) => t.id === id)
      if (closedTrade && closedTrade.pnl !== undefined && closedTrade.stopLoss) {
        const risk = Math.abs(closedTrade.entryPrice - closedTrade.stopLoss) * closedTrade.quantity
        closedTrade.rMultiple = risk > 0 ? closedTrade.pnl / risk : 0
      }
      // Replays auto-close positions; every close counts as practice either way.
      if (closedTrade?.pnl !== undefined) {
        useGamificationStore
          .getState()
          .track('tradeClosed', { win: closedTrade.pnl > 0 })
      }
      return {
        trades: updated,
        openTrades: updated.filter((t) => t.status === 'open'),
        closedTrades: updated.filter((t) => t.status === 'closed'),
      }
    })
  },

  clearTrades: () => set({ trades: [], openTrades: [], closedTrades: [] }),

  loadTrades: (trades) =>
    set({
      trades,
      openTrades: trades.filter((t) => t.status === 'open'),
      closedTrades: trades.filter((t) => t.status === 'closed'),
    }),

  updateSLTP: (id, stopLoss, takeProfit) => {
    set((s) => ({
      trades: s.trades.map((t) =>
        t.id === id ? { ...t, stopLoss, takeProfit } : t
      ),
      openTrades: s.openTrades.map((t) =>
        t.id === id ? { ...t, stopLoss, takeProfit } : t
      ),
    }))
  },
}))
