import { create } from 'zustand'
import { supabase } from '../lib/supabase'
import { useAuthStore } from './authStore'
import { useGamificationStore } from './gamificationStore'
import type { Trade } from '../types'
import type { JournalAnnotation, JournalEntry } from '../types/journal'

interface JournalStore {
  entries: JournalEntry[]
  loading: boolean
  error: string | null
  /** Set when an insert is refused by the plan limit, so the UI can upsell. */
  limitHit: boolean

  load: () => Promise<void>
  logTrade: (trade: Trade, symbol: string, sessionId: string | null) => Promise<void>
  annotate: (id: string, patch: Partial<JournalAnnotation>) => Promise<void>
  remove: (id: string) => Promise<void>
  clearError: () => void
}

/** Postgres raises our plan-limit exceptions with this SQLSTATE. */
function isLimitError(message: string): boolean {
  return /journal entries|saved sessions|not available on the/.test(message)
}

export const useJournalStore = create<JournalStore>((set, get) => ({
  entries: [],
  loading: false,
  error: null,
  limitHit: false,

  load: async () => {
    const userId = useAuthStore.getState().session?.user.id
    if (!userId) return

    set({ loading: true, error: null })
    const { data, error } = await supabase
      .from('journal_entries')
      .select('*')
      .order('entry_time', { ascending: false })

    if (error) set({ error: error.message, loading: false })
    else set({ entries: (data ?? []) as JournalEntry[], loading: false })
  },

  logTrade: async (trade, symbol, sessionId) => {
    const userId = useAuthStore.getState().session?.user.id
    if (!userId) return

    // Don't re-log a trade we already have (replaying a loaded session).
    if (get().entries.some((e) => e.client_trade_id === trade.id)) return

    const row = {
      user_id: userId,
      session_id: sessionId,
      client_trade_id: trade.id,
      symbol,
      direction: trade.type,
      quantity: trade.quantity,
      entry_price: trade.entryPrice,
      exit_price: trade.exitPrice ?? null,
      stop_loss: trade.stopLoss || null,
      take_profit: trade.takeProfit || null,
      entry_time: trade.entryTime,
      exit_time: trade.exitTime ?? null,
      duration: trade.duration ?? null,
      pnl: trade.pnl ?? null,
      r_multiple: trade.rMultiple ?? null,
    }

    const { data, error } = await supabase
      .from('journal_entries')
      .insert(row)
      .select()
      .single()

    if (error) {
      // A duplicate means another tab or a re-render beat us to it -- harmless.
      if (error.code === '23505') return
      set({
        error: error.message,
        limitHit: isLimitError(error.message),
      })
      return
    }

    set((s) => ({ entries: [data as JournalEntry, ...s.entries] }))
  },

  annotate: async (id, patch) => {
    // Optimistic: annotating should feel instant while typing.
    const before = get().entries
    set((s) => ({
      entries: s.entries.map((e) => (e.id === id ? { ...e, ...patch } : e)),
    }))

    // Every annotation is a rep in the journal habit, even a half-tagged one.
    useGamificationStore
      .getState()
      .track('journalTagged', { tags: patch.tags ?? [] })

    const { error } = await supabase.from('journal_entries').update(patch).eq('id', id)
    if (error) set({ entries: before, error: error.message })
  },

  remove: async (id) => {
    const before = get().entries
    set((s) => ({ entries: s.entries.filter((e) => e.id !== id) }))

    const { error } = await supabase.from('journal_entries').delete().eq('id', id)
    if (error) set({ entries: before, error: error.message })
  },

  clearError: () => set({ error: null, limitHit: false }),
}))
