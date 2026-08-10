import type { Trade } from '../types'

export interface ChallengeRules {
  accountSize: number
  profitTargetPct: number
  dailyLossPct: number
  maxDrawdownPct: number
  minTradingDays: number
}

/** FTMO-shaped defaults, the numbers most firms actually use. */
export const CHALLENGE_PRESETS: { name: string; rules: ChallengeRules }[] = [
  {
    name: 'Two-step evaluation',
    rules: {
      accountSize: 100_000,
      profitTargetPct: 10,
      dailyLossPct: 5,
      maxDrawdownPct: 10,
      minTradingDays: 4,
    },
  },
  {
    name: 'One-step aggressive',
    rules: {
      accountSize: 50_000,
      profitTargetPct: 10,
      dailyLossPct: 4,
      maxDrawdownPct: 6,
      minTradingDays: 0,
    },
  },
  {
    name: 'Funded account',
    rules: {
      accountSize: 100_000,
      profitTargetPct: 5,
      dailyLossPct: 5,
      maxDrawdownPct: 10,
      minTradingDays: 0,
    },
  },
]

export type BreachReason = 'daily_loss' | 'max_drawdown'

export interface ChallengeProgress {
  equity: number
  peakEquity: number
  realisedPnL: number

  /** Profit target */
  targetEquity: number
  profitPct: number
  profitProgress: number

  /** Max overall drawdown, measured from the starting balance. */
  drawdownFloor: number
  drawdownUsedPct: number
  drawdownRemaining: number

  /** Daily loss, measured from equity at the start of the current trading day. */
  dayStartEquity: number
  dayPnL: number
  dailyLossFloor: number
  dailyUsedPct: number
  dailyRemaining: number

  tradingDays: number
  daysRemaining: number

  passed: boolean
  breach: BreachReason | null
}

/** UTC calendar day of a millisecond timestamp, as a sortable key. */
function dayKey(ts: number): string {
  return new Date(ts).toISOString().slice(0, 10)
}

/**
 * Evaluates a challenge against closed trades.
 *
 * Deliberately conservative in two places, matching how real firms score:
 *  - Max drawdown is static from the starting balance, not trailing from peak.
 *    Trailing is stricter and some firms use it, but static is the common case.
 *  - The daily-loss floor resets each UTC day at that day's opening equity,
 *    which is why trades are grouped by candle timestamp rather than wall clock.
 *
 * `floatingPnL` folds an open position into the equity used for breach checks,
 * because firms count unrealised losses against you in real time.
 */
export function evaluateChallenge(
  rules: ChallengeRules,
  closedTrades: Trade[],
  floatingPnL = 0
): ChallengeProgress {
  const { accountSize } = rules

  const ordered = [...closedTrades]
    .filter((t) => t.exitTime != null)
    .sort((a, b) => (a.exitTime ?? 0) - (b.exitTime ?? 0))

  const realisedPnL = ordered.reduce((s, t) => s + (t.pnl ?? 0), 0)
  const equity = accountSize + realisedPnL + floatingPnL

  // Walk the trades in order so we can catch a breach that happened mid-run and
  // has since been recovered -- a breach is permanent once it occurs.
  let running = accountSize
  let peakEquity = accountSize
  let breach: BreachReason | null = null

  const drawdownFloor = accountSize * (1 - rules.maxDrawdownPct / 100)

  const days = new Map<string, { start: number; end: number }>()
  let currentDay = ''
  let dayStart = accountSize

  for (const trade of ordered) {
    const key = dayKey(trade.exitTime ?? 0)
    if (key !== currentDay) {
      currentDay = key
      dayStart = running
      days.set(key, { start: dayStart, end: running })
    }

    running += trade.pnl ?? 0
    peakEquity = Math.max(peakEquity, running)
    days.set(key, { start: dayStart, end: running })

    if (!breach && running < drawdownFloor) breach = 'max_drawdown'

    const dailyFloorForDay = dayStart * (1 - rules.dailyLossPct / 100)
    if (!breach && running < dailyFloorForDay) breach = 'daily_loss'
  }

  // Fold the open position into the live figures too.
  const liveEquity = running + floatingPnL
  peakEquity = Math.max(peakEquity, liveEquity)

  const todayKey = currentDay || dayKey(Date.now())
  const dayStartEquity = days.get(todayKey)?.start ?? accountSize
  const dailyLossFloor = dayStartEquity * (1 - rules.dailyLossPct / 100)

  if (!breach && liveEquity < drawdownFloor) breach = 'max_drawdown'
  if (!breach && liveEquity < dailyLossFloor) breach = 'daily_loss'

  const tradingDays = days.size
  const targetEquity = accountSize * (1 + rules.profitTargetPct / 100)
  const profit = equity - accountSize
  const targetProfit = targetEquity - accountSize

  const passed =
    !breach && equity >= targetEquity && tradingDays >= rules.minTradingDays

  return {
    equity,
    peakEquity,
    realisedPnL,

    targetEquity,
    profitPct: (profit / accountSize) * 100,
    profitProgress: targetProfit > 0 ? Math.max(0, (profit / targetProfit) * 100) : 0,

    drawdownFloor,
    drawdownUsedPct: Math.max(
      0,
      ((accountSize - equity) / (accountSize - drawdownFloor)) * 100
    ),
    drawdownRemaining: equity - drawdownFloor,

    dayStartEquity,
    dayPnL: equity - dayStartEquity,
    dailyLossFloor,
    dailyUsedPct: Math.max(
      0,
      ((dayStartEquity - equity) / (dayStartEquity - dailyLossFloor)) * 100
    ),
    dailyRemaining: equity - dailyLossFloor,

    tradingDays,
    daysRemaining: Math.max(0, rules.minTradingDays - tradingDays),

    passed,
    breach,
  }
}

export const BREACH_COPY: Record<BreachReason, string> = {
  daily_loss: 'Daily loss limit breached',
  max_drawdown: 'Maximum drawdown breached',
}
