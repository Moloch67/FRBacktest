import { create } from 'zustand'
import { supabase } from '../lib/supabase'
import { useAuthStore } from './authStore'
import { useMarketStore } from './marketStore'
import { useSessionStore } from './sessionStore'
import { useGamificationStore } from './gamificationStore'
import { useNotificationStore } from './notificationStore'
import type { ChallengeRules } from '../utils/propFirm'

export interface Challenge {
  id: string
  user_id: string
  session_id: string | null
  name: string
  symbol: string
  account_size: number
  profit_target_pct: number
  daily_loss_pct: number
  max_drawdown_pct: number
  min_trading_days: number
  status: 'active' | 'passed' | 'failed' | 'abandoned'
  breach_reason: string | null
  final_equity: number | null
  peak_equity: number | null
  trading_days: number
  started_at: string
  ended_at: string | null
}

interface ChallengeStore {
  challenges: Challenge[]
  active: Challenge | null
  loading: boolean
  error: string | null

  load: () => Promise<void>
  start: (name: string, rules: ChallengeRules) => Promise<void>
  finish: (
    status: 'passed' | 'failed' | 'abandoned',
    result: { finalEquity: number; peakEquity: number; tradingDays: number; breach?: string | null }
  ) => Promise<void>
  clearError: () => void
}

export function rulesOf(c: Challenge): ChallengeRules {
  return {
    accountSize: Number(c.account_size),
    profitTargetPct: Number(c.profit_target_pct),
    dailyLossPct: Number(c.daily_loss_pct),
    maxDrawdownPct: Number(c.max_drawdown_pct),
    minTradingDays: c.min_trading_days,
  }
}

export const useChallengeStore = create<ChallengeStore>((set, get) => ({
  challenges: [],
  active: null,
  loading: false,
  error: null,

  load: async () => {
    if (!useAuthStore.getState().session) return
    set({ loading: true, error: null })

    const { data, error } = await supabase
      .from('challenges')
      .select('*')
      .order('started_at', { ascending: false })

    if (error) {
      set({ error: error.message, loading: false })
      return
    }

    const challenges = (data ?? []) as Challenge[]
    set({
      challenges,
      active: challenges.find((c) => c.status === 'active') ?? null,
      loading: false,
    })
  },

  start: async (name, rules) => {
    const userId = useAuthStore.getState().session?.user.id
    if (!userId) return

    set({ error: null })

    const { data, error } = await supabase
      .from('challenges')
      .insert({
        user_id: userId,
        session_id: useSessionStore.getState().activeId,
        name,
        symbol: useMarketStore.getState().selectedSymbol,
        account_size: rules.accountSize,
        profit_target_pct: rules.profitTargetPct,
        daily_loss_pct: rules.dailyLossPct,
        max_drawdown_pct: rules.maxDrawdownPct,
        min_trading_days: rules.minTradingDays,
      })
      .select()
      .single()

    if (error) {
      // The partial unique index gives 23505 when one is already running.
      set({
        error:
          error.code === '23505'
            ? 'You already have a challenge running. Finish it first.'
            : error.message,
      })
      return
    }

    const challenge = data as Challenge
    useGamificationStore.getState().track('challengeStarted')
    set((s) => ({ challenges: [challenge, ...s.challenges], active: challenge }))
  },

  finish: async (status, result) => {
    const active = get().active
    if (!active) return

    const patch = {
      status,
      breach_reason: result.breach ?? null,
      final_equity: result.finalEquity,
      peak_equity: result.peakEquity,
      trading_days: result.tradingDays,
      ended_at: new Date().toISOString(),
    }

    const { data, error } = await supabase
      .from('challenges')
      .update(patch)
      .eq('id', active.id)
      .select()
      .single()

    if (error) {
      set({ error: error.message })
      return
    }

    const updated = data as Challenge
    // Pass/fail is worth a bell ping -- it's the platform's biggest moment.
    const track = useGamificationStore.getState().track
    if (status === 'passed') {
      track('challengePassed')
      useNotificationStore.getState().notify({
        icon: 'trophy',
        title: `Challenge passed: ${updated.name}`,
        body: `${updated.symbol} · final equity $${Number(updated.final_equity ?? 0).toLocaleString()}. Get your certificate on the dashboard.`,
        link: '/dashboard',
      })
    } else if (status === 'failed') {
      track('challengeFailed')
      useNotificationStore.getState().notify({
        icon: 'alert',
        title: `Challenge failed: ${updated.name}`,
        body: updated.breach_reason ?? 'The rules got the better of this attempt.',
        link: '/replay',
      })
    }
    set((s) => ({
      challenges: s.challenges.map((c) => (c.id === updated.id ? updated : c)),
      active: null,
    }))
  },

  clearError: () => set({ error: null }),
}))
