import type { PlanTier } from '../types/auth'

/**
 * What each plan unlocks.
 *
 * This drives the UI: locks, upsells, disabled options. It is NOT security --
 * the real enforcement lives in supabase/migrations/0002_plan_limits.sql.
 * Change a limit here and change it there too.
 */
export interface PlanConfig {
  id: PlanTier
  name: string
  price: string
  blurb: string
  /** Symbols this plan may load. '*' means all of them. */
  markets: string[] | '*'
  /** Saved backtest sessions. -1 = unlimited. */
  maxSessions: number
  /** Stored journal entries. -1 = unlimited. */
  maxJournalEntries: number
  features: {
    statistics: boolean
    monteCarlo: boolean
    exportCsv: boolean
    unlimitedReplaySpeed: boolean
    scanner: boolean
    portfolio: boolean
  }
  /** Shown on the pricing/upgrade screen. */
  highlights: string[]
}

export const PLANS: Record<PlanTier, PlanConfig> = {
  free: {
    id: 'free',
    name: 'Free',
    price: '$0',
    blurb: 'Replay only, with a couple of markets to get a feel for it.',
    markets: ['EURUSD', 'GBPUSD'],
    maxSessions: 3,
    maxJournalEntries: 50,
    features: {
      statistics: false,
      monteCarlo: false,
      exportCsv: false,
      unlimitedReplaySpeed: false,
      scanner: false,
      portfolio: false,
    },
    highlights: [
      'Replay on 2 markets',
      '3 saved sessions',
      'Journal capped at 50 trades',
    ],
  },
  pro: {
    id: 'pro',
    name: 'Pro',
    price: '$—',
    blurb: 'Full statistics and the complete market list.',
    markets: ['EURUSD', 'GBPUSD', 'USDJPY', 'BTCUSD'],
    maxSessions: 50,
    maxJournalEntries: -1,
    features: {
      statistics: true,
      monteCarlo: true,
      exportCsv: true,
      unlimitedReplaySpeed: true,
      scanner: true,
      portfolio: true,
    },
    highlights: [
      'All markets',
      'Full statistics suite',
      'Monte Carlo projections',
      'Signal scanner',
      'Portfolio backtests',
      'Unlimited journal',
      '50 saved sessions',
      'CSV export',
    ],
  },
  elite: {
    id: 'elite',
    name: 'Elite',
    price: '$—',
    blurb: 'Everything, uncapped.',
    markets: '*',
    maxSessions: -1,
    maxJournalEntries: -1,
    features: {
      statistics: true,
      monteCarlo: true,
      exportCsv: true,
      unlimitedReplaySpeed: true,
      scanner: true,
      portfolio: true,
    },
    highlights: ['Everything in Pro', 'Unlimited saved sessions', 'Priority support'],
  },
}

export const PLAN_ORDER: PlanTier[] = ['free', 'pro', 'elite']

export function planConfig(plan: PlanTier): PlanConfig {
  return PLANS[plan] ?? PLANS.free
}

export function canUseMarket(plan: PlanTier, symbol: string): boolean {
  const { markets } = planConfig(plan)
  return markets === '*' || markets.includes(symbol)
}

export function hasFeature(
  plan: PlanTier,
  feature: keyof PlanConfig['features']
): boolean {
  return planConfig(plan).features[feature]
}

/** The cheapest plan that unlocks a feature -- for "Upgrade to X" copy. */
export function requiredPlanFor(feature: keyof PlanConfig['features']): PlanTier {
  return PLAN_ORDER.find((p) => PLANS[p].features[feature]) ?? 'elite'
}
