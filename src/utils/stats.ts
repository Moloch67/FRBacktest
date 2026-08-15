import type { Trade, TradeStats, EquityPoint } from '../types'

export function computeStats(trades: Trade[]): TradeStats {
  const closed = trades.filter((t) => t.status === 'closed')
  const totalTrades = closed.length
  const winning = closed.filter((t) => (t.pnl ?? 0) > 0)
  const losing = closed.filter((t) => (t.pnl ?? 0) < 0)
  const winningTrades = winning.length
  const losingTrades = losing.length
  const decisiveTrades = winningTrades + losingTrades
  const winRate = decisiveTrades > 0 ? winningTrades / decisiveTrades : 0
  const longTrades = closed.filter((t) => t.type === 'long').length
  const shortTrades = closed.filter((t) => t.type === 'short').length

  const rrValues = closed.map((t) => t.rMultiple ?? 0)
  const avgRR = rrValues.length > 0
    ? rrValues.reduce((a, b) => a + b, 0) / rrValues.length
    : 0

  const winPnLs = winning.map((t) => t.pnl ?? 0)
  const losePnLs = losing.map((t) => t.pnl ?? 0)
  const avgWin = winPnLs.length > 0
    ? winPnLs.reduce((a, b) => a + b, 0) / winPnLs.length
    : 0
  const avgLoss = losePnLs.length > 0
    ? Math.abs(losePnLs.reduce((a, b) => a + b, 0) / losePnLs.length)
    : 0

  const totalProfit = winPnLs.reduce((a, b) => a + b, 0)
  const totalLoss = Math.abs(losePnLs.reduce((a, b) => a + b, 0))
  const netPnL = closed.reduce((s, t) => s + (t.pnl ?? 0), 0)
  const profitFactor = totalLoss > 0 ? totalProfit / totalLoss : totalProfit > 0 ? Infinity : 0
  const expectancy = totalTrades > 0 ? netPnL / totalTrades : 0

  const largestWin = winPnLs.length > 0 ? Math.max(...winPnLs) : 0
  const largestLoss = losePnLs.length > 0 ? Math.max(...losePnLs.map(Math.abs)) : 0

  const durations = closed.map((t) => t.duration ?? 0)
  const avgTradeDuration = durations.length > 0
    ? durations.reduce((a, b) => a + b, 0) / durations.length
    : 0

  let consecutiveWins = 0
  let consecutiveLosses = 0
  let currentStreak = 0
  for (const t of [...closed].sort((a, b) => (a.exitTime ?? 0) - (b.exitTime ?? 0))) {
    if ((t.pnl ?? 0) > 0) {
      currentStreak = currentStreak > 0 ? currentStreak + 1 : 1
    } else if ((t.pnl ?? 0) < 0) {
      currentStreak = currentStreak < 0 ? currentStreak - 1 : -1
    }
    consecutiveWins = Math.max(consecutiveWins, currentStreak > 0 ? currentStreak : 0)
    consecutiveLosses = Math.max(consecutiveLosses, currentStreak < 0 ? Math.abs(currentStreak) : 0)
  }

  return {
    totalTrades,
    winningTrades,
    losingTrades,
    winRate,
    longTrades,
    shortTrades,
    avgRR,
    avgWin,
    avgLoss,
    totalProfit,
    netPnL,
    profitFactor,
    expectancy,
    maxDrawdown: computeMaxDrawdown(trades),
    largestWin,
    largestLoss,
    avgTradeDuration,
    consecutiveWins,
    consecutiveLosses,
  }
}

export function computeEquityCurve(trades: Trade[]): EquityPoint[] {
  const sorted = [...trades]
    .filter((t) => t.status === 'closed' && t.exitTime)
    .sort((a, b) => (a.exitTime ?? 0) - (b.exitTime ?? 0))

  const curve: EquityPoint[] = []
  let equity = 0
  for (const t of sorted) {
    equity += t.pnl ?? 0
    curve.push({ time: t.exitTime!, equity })
  }
  return curve
}

function computeMaxDrawdown(trades: Trade[]): number {
  const sorted = [...trades]
    .filter((t) => t.status === 'closed' && t.exitTime)
    .sort((a, b) => (a.exitTime ?? 0) - (b.exitTime ?? 0))

  let peak = 0
  let maxDd = 0
  let equity = 0
  for (const t of sorted) {
    equity += t.pnl ?? 0
    if (equity > peak) peak = equity
    const dd = peak > 0 ? (peak - equity) / peak : 0
    if (dd > maxDd) maxDd = dd
  }
  return maxDd
}

export function getMonthlyPerformance(trades: Trade[]): { month: string; pnl: number }[] {
  const map = new Map<string, number>()
  for (const t of trades.filter((t) => t.status === 'closed' && t.exitTime)) {
    const d = new Date(t.exitTime!)
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
    map.set(key, (map.get(key) ?? 0) + (t.pnl ?? 0))
  }
  return Array.from(map.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([month, pnl]) => ({ month, pnl }))
}

export function getDailyPerformance(trades: Trade[]): { day: string; pnl: number }[] {
  const map = new Map<string, number>()
  for (const t of trades.filter((t) => t.status === 'closed' && t.exitTime)) {
    const d = new Date(t.exitTime!)
    const key = d.toLocaleDateString('en-US')
    map.set(key, (map.get(key) ?? 0) + (t.pnl ?? 0))
  }
  return Array.from(map.entries())
    .sort(([a], [b]) => new Date(a).getTime() - new Date(b).getTime())
    .map(([day, pnl]) => ({ day, pnl }))
}

export function getRMultipleDistribution(trades: Trade[]): { range: string; count: number }[] {
  const closed = trades.filter((t) => t.status === 'closed')
  const bins: { min: number; max: number; label: string }[] = [
    { min: -Infinity, max: -3, label: '< -3R' },
    { min: -3, max: -2, label: '-3R' },
    { min: -2, max: -1, label: '-2R' },
    { min: -1, max: -0.5, label: '-1R' },
    { min: -0.5, max: 0, label: '-0.5R' },
    { min: 0, max: 0.5, label: '+0.5R' },
    { min: 0.5, max: 1, label: '+1R' },
    { min: 1, max: 2, label: '+2R' },
    { min: 2, max: 3, label: '+3R' },
    { min: 3, max: Infinity, label: '> +3R' },
  ]
  return bins.map((b) => ({
    range: b.label,
    count: closed.filter((t) => {
      const r = t.rMultiple ?? 0
      return r > b.min && r <= b.max
    }).length,
  }))
}
