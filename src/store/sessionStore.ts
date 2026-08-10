import { create } from 'zustand'
import { supabase } from '../lib/supabase'
import { useAuthStore } from './authStore'
import { useTradeStore } from './tradeStore'
import { useReplayStore } from './replayStore'
import { useMarketStore } from './marketStore'
import { useGamificationStore } from './gamificationStore'
import type { Trade } from '../types'

export interface SavedSession {
  id: string
  user_id: string
  name: string
  symbol: string
  trades: Trade[]
  start_index: number
  current_index: number
  notes: string | null
  created_at: string
  updated_at: string
}

interface SessionStore {
  sessions: SavedSession[]
  /** The session the current replay was loaded from or last saved to. */
  activeId: string | null
  loading: boolean
  saving: boolean
  error: string | null
  limitHit: boolean

  load: () => Promise<void>
  save: (name: string) => Promise<void>
  update: () => Promise<void>
  open: (id: string) => Promise<void>
  remove: (id: string) => Promise<void>
  clearError: () => void
}

export const useSessionStore = create<SessionStore>((set, get) => ({
  sessions: [],
  activeId: null,
  loading: false,
  saving: false,
  error: null,
  limitHit: false,

  load: async () => {
    if (!useAuthStore.getState().session) return
    set({ loading: true, error: null })

    const { data, error } = await supabase
      .from('sessions')
      .select('*')
      .order('updated_at', { ascending: false })

    if (error) set({ error: error.message, loading: false })
    else set({ sessions: (data ?? []) as SavedSession[], loading: false })
  },

  save: async (name) => {
    const userId = useAuthStore.getState().session?.user.id
    if (!userId) return

    set({ saving: true, error: null, limitHit: false })

    const { trades } = useTradeStore.getState()
    const { startIndex, currentIndex } = useReplayStore.getState()
    const { selectedSymbol } = useMarketStore.getState()

    const { data, error } = await supabase
      .from('sessions')
      .insert({
        user_id: userId,
        name: name.trim() || 'Untitled session',
        symbol: selectedSymbol,
        trades,
        start_index: startIndex,
        current_index: currentIndex,
      })
      .select()
      .single()

    if (error) {
      set({
        saving: false,
        error: error.message,
        // The DB trigger raises a readable message for both plan rules.
        limitHit: /saved sessions|not available on the/.test(error.message),
      })
      return
    }

    const session = data as SavedSession
    useGamificationStore.getState().track('sessionSaved')
    set((s) => ({
      sessions: [session, ...s.sessions],
      activeId: session.id,
      saving: false,
    }))
  },

  /** Overwrite the active session with the current replay state. */
  update: async () => {
    const { activeId } = get()
    if (!activeId) return

    set({ saving: true, error: null })

    const { trades } = useTradeStore.getState()
    const { startIndex, currentIndex } = useReplayStore.getState()

    const { data, error } = await supabase
      .from('sessions')
      .update({ trades, start_index: startIndex, current_index: currentIndex })
      .eq('id', activeId)
      .select()
      .single()

    if (error) {
      set({ saving: false, error: error.message })
      return
    }

    const session = data as SavedSession
    set((s) => ({
      sessions: s.sessions.map((x) => (x.id === session.id ? session : x)),
      saving: false,
    }))
  },

  open: async (id) => {
    const session = get().sessions.find((s) => s.id === id)
    if (!session) return

    useMarketStore.getState().setSymbol(session.symbol)
    useTradeStore.getState().loadTrades(session.trades ?? [])
    useReplayStore.getState().restore(session.start_index, session.current_index)

    set({ activeId: id })
  },

  remove: async (id) => {
    const before = get().sessions
    set((s) => ({
      sessions: s.sessions.filter((x) => x.id !== id),
      activeId: s.activeId === id ? null : s.activeId,
    }))

    const { error } = await supabase.from('sessions').delete().eq('id', id)
    if (error) set({ sessions: before, error: error.message })
  },

  clearError: () => set({ error: null, limitHit: false }),
}))
