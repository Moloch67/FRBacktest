import type { JournalEntry } from '../types/journal'

export interface JournalSummary {
  total: number
  wins: number
  losses: number
  winRate: number
  netPnL: number
  avgR: number
  expectancy: number
  profitFactor: number
  bestR: number
  worstR: number
  unannotated: number
}

export function summarise(entries: JournalEntry[]): JournalSummary {
  const total = entries.length
  const wins = entries.filter((e) => (e.pnl ?? 0) > 0).length
  const losses = entries.filter((e) => (e.pnl ?? 0) < 0).length
  const netPnL = entries.reduce((s, e) => s + (e.pnl ?? 0), 0)

  const rs = entries.map((e) => e.r_multiple ?? 0)
  const avgR = total ? rs.reduce((s, r) => s + r, 0) / total : 0

  const grossWin = entries.reduce((s, e) => s + Math.max(0, e.pnl ?? 0), 0)
  const grossLoss = entries.reduce((s, e) => s + Math.min(0, e.pnl ?? 0), 0)

  return {
    total,
    wins,
    losses,
    winRate: total ? (wins / total) * 100 : 0,
    netPnL,
    avgR,
    // Expectancy in R is just the mean R, which is the number that matters most.
    expectancy: avgR,
    profitFactor: grossLoss !== 0 ? grossWin / Math.abs(grossLoss) : grossWin > 0 ? Infinity : 0,
    bestR: total ? Math.max(...rs) : 0,
    worstR: total ? Math.min(...rs) : 0,
    unannotated: entries.filter((e) => !e.setup && !e.notes && e.tags.length === 0).length,
  }
}

export interface TagBreakdown {
  label: string
  trades: number
  winRate: number
  avgR: number
  netPnL: number
}

/**
 * Performance grouped by a field -- the point of tagging. Sorted worst-first,
 * because the losing buckets are the ones worth looking at.
 */
export function breakdownBy(
  entries: JournalEntry[],
  key: (e: JournalEntry) => string[]
): TagBreakdown[] {
  const buckets = new Map<string, JournalEntry[]>()

  for (const entry of entries) {
    for (const label of key(entry)) {
      if (!label) continue
      const list = buckets.get(label) ?? []
      list.push(entry)
      buckets.set(label, list)
    }
  }

  return [...buckets.entries()]
    .map(([label, list]) => {
      const wins = list.filter((e) => (e.pnl ?? 0) > 0).length
      return {
        label,
        trades: list.length,
        winRate: (wins / list.length) * 100,
        avgR: list.reduce((s, e) => s + (e.r_multiple ?? 0), 0) / list.length,
        netPnL: list.reduce((s, e) => s + (e.pnl ?? 0), 0),
      }
    })
    .sort((a, b) => a.avgR - b.avgR)
}
