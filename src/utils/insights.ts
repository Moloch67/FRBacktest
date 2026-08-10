import type { JournalEntry } from '../types/journal'

export interface Insight {
  id: string
  tone: 'good' | 'bad' | 'neutral'
  title: string
  body: string
}

/**
 * Pattern detection over your own journal -- the "AI analysis" from the
 * feature brief, done honestly with counting rather than a hallucinating
 * model. Every claim is computed from the entries list passed in, and every
 * insight carries its sample size so the reader can judge it.
 */

const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']

function avgR(list: JournalEntry[]): number {
  if (list.length === 0) return 0
  return list.reduce((s, e) => s + (e.r_multiple ?? 0), 0) / list.length
}

function netPnL(list: JournalEntry[]): number {
  return list.reduce((s, e) => s + (e.pnl ?? 0), 0)
}

function buckets<T extends string>(
  entries: JournalEntry[],
  key: (e: JournalEntry) => T | null,
  min: number
): { label: T; list: JournalEntry[] }[] {
  const map = new Map<T, JournalEntry[]>()
  for (const e of entries) {
    const k = key(e)
    if (!k) continue
    const list = map.get(k) ?? []
    list.push(e)
    map.set(k, list)
  }
  return [...map.entries()]
    .filter(([, list]) => list.length >= min)
    .map(([label, list]) => ({ label, list }))
    .sort((a, b) => avgR(a.list) - avgR(b.list))
}

export function analyze(entries: JournalEntry[]): Insight[] {
  if (entries.length < 3) return []
  const out: Insight[] = []
  const n = entries.length

  const win = (list: JournalEntry[]) => list.filter((e) => (e.pnl ?? 0) > 0).length

  // --- Weekday / time-of-day timing -------------------------------------
  const weekdays = buckets(entries, (e) => WEEKDAYS[new Date(e.entry_time).getDay()] as string, 3)
  if (weekdays.length >= 2) {
    const worst = weekdays[0]
    const best = weekdays[weekdays.length - 1]
    if (avgR(worst.list) < -0.05 && avgR(best.list) - avgR(worst.list) > 0.4) {
      out.push({
        id: 'weekday',
        tone: avgR(worst.list) < 0 ? 'bad' : 'neutral',
        title: `${worst.label} is your losing day`,
        body: `${worst.list.length} trades on ${worst.label} average ${avgR(worst.list).toFixed(2)}R, against ${avgR(best.list).toFixed(2)}R on ${best.label}. If the difference is a day-of-week market pattern you don't know, it's a day to not trade.`,
      })
    }
  }

  const hours = buckets(entries, (e) => {
    const h = new Date(e.entry_time).getHours()
    return h < 6 ? 'Night' : h < 12 ? 'Morning' : h < 18 ? 'Afternoon' : 'Evening'
  }, 3)
  if (hours.length >= 2) {
    const worst = hours[0]
    const best = hours[hours.length - 1]
    if (avgR(worst.list) < -0.05 && avgR(best.list) - avgR(worst.list) > 0.4) {
      out.push({
        id: 'hour',
        tone: avgR(worst.list) < 0 ? 'bad' : 'neutral',
        title: `${worst.label} trades bleed you`,
        body: `${worst.list.length} ${worst.label} trades at ${avgR(worst.list).toFixed(2)}R average vs ${avgR(best.list).toFixed(2)}R in the ${best.label.toLowerCase()}. Same setup at a different time is a different trade.`,
      })
    }
  }

  // --- Setup with the worst average -------------------------------------
  const setups = buckets(entries, (e) => e.setup, 3)
  if (setups.length > 0 && avgR(setups[0].list) < -0.15) {
    const s = setups[0]
    out.push({
      id: 'setup',
      tone: 'bad',
      title: `${s.label} is costing you ${(-avgR(s.list)).toFixed(2)}R per trade`,
      body: `${s.list.length} ${s.label} trades, ${win(s.list)} wins, ${avgR(s.list).toFixed(2)}R average, ${netPnL(s.list) >= 0 ? 'net positive' : 'net negative'}. Either the setup is bad or the way you take it is.`,
    })
  }

  // --- Worst mistake tag -------------------------------------------------
  const tags = buckets(
    entries,
    (e) => (e.tags.length > 0 ? e.tags[0] : null),
    2
  ).sort((a, b) => netPnL(a.list) - netPnL(b.list))
  if (tags.length > 0 && netPnL(tags[0].list) < 0) {
    const t = tags[0]
    out.push({
      id: 'tag',
      tone: 'bad',
      title: `"${t.label}" is your most expensive habit`,
      body: `${t.list.length} trades tagged ${t.label} for ${netPnL(t.list) < 0 ? 'âˆ’' : ''}$${Math.abs(netPnL(t.list)).toFixed(0)}. The fix isn't a better strategy â€” it's not doing this.`,
    })
  }

  // --- Emotion correlation ----------------------------------------------
  const emotions = buckets(entries, (e) => e.emotion, 3)
  if (emotions.length >= 2) {
    const worst = emotions[0]
    const best = emotions[emotions.length - 1]
    if (avgR(worst.list) < 0 && avgR(best.list) - avgR(worst.list) > 0.3) {
      out.push({
        id: 'emotion',
        tone: 'bad',
        title: `${worst.label} is a tell`,
        body: `${worst.list.length} trades where you felt ${worst.label.toLowerCase()} averaged ${avgR(worst.list).toFixed(2)}R; ${best.label.toLowerCase()} ones averaged ${avgR(best.list).toFixed(2)}R. If you can name the emotion at entry, you can refuse the trade.`,
      })
    }
  }

  // --- Behaviour after a win --------------------------------------------
  const ordered = [...entries].sort((a, b) => a.entry_time - b.entry_time)
  const afterWin = ordered.filter((_, i) => i > 0 && (ordered[i - 1].pnl ?? 0) > 0)
  if (afterWin.length >= 5) {
    const overallWR = (win(ordered) / ordered.length) * 100
    const afterWR = (win(afterWin) / afterWin.length) * 100
    if (afterWR < overallWR - 8) {
      out.push({
        id: 'afterWin',
        tone: 'bad',
        title: `Wins make you sloppy`,
        body: `${afterWin.length} trades straight after a winner: ${afterWR.toFixed(0)}% win rate, vs ${overallWR.toFixed(0)}% overall. Classic overtrading after green â€” a cooldown rule might be worth more than any indicator.`,
      })
    } else if (afterWR > overallWR + 8) {
      out.push({
        id: 'afterWin',
        tone: 'good',
        title: `Wins prime you`,
        body: `${afterWin.length} trades straight after a winner: ${afterWR.toFixed(0)}% win rate, vs ${overallWR.toFixed(0)}% overall. You trade better in flow â€” the data says keep going after green.`,
      })
    }
  }

  // --- Current losing run -------------------------------------------------
  let run = 0
  for (let i = ordered.length - 1; i >= 0; i--) {
    if ((ordered[i].pnl ?? 0) < 0) run += 1
    else break
  }
  if (run >= 3) {
    out.push({
      id: 'lossRun',
      tone: 'bad',
      title: `You're ${run} losses deep right now`,
      body: `The last ${run} trades closed negative. After two in a row, the third is usually a revenge trade â€” if this run ends here, treat the next entry as a small, pre-planned test, not a recovery mission.`,
    })
  }

  // --- Positive expectancy milestone --------------------------------------
  const exp = avgR(ordered)
  if (n >= 10 && exp > 0.1) {
    out.push({
      id: 'expectancy',
      tone: 'good',
      title: `Your edge is measurable`,
      body: `${n} trades average ${exp.toFixed(2)}R per trade. Still a small sample, but the number that decides whether you're a trader or a gambler is positive. Keep logging and watch it drift.`,
    })
  }

  // --- Unannotated ---------------------------------------------------------
  const unannotated = ordered.filter((e) => !e.setup && !e.notes && e.tags.length === 0)
  if (n >= 5 && unannotated.length / n >= 0.4) {
    out.push({
      id: 'unannotated',
      tone: 'neutral',
      title: `${((unannotated.length / n) * 100).toFixed(0)}% of trades have no write-up`,
      body: `Open the ${unannotated.length} unannotated trades and tag the setup + one mistake tag. Pattern detection needs labels â€” untagged trades are invisible to analysis.`,
    })
  }

  // --- The single worst trade ----------------------------------------------
  const worstTrade = [...ordered].sort((a, b) => (a.r_multiple ?? 0) - (b.r_multiple ?? 0))[0]
  if (worstTrade && (worstTrade.r_multiple ?? 0) <= -2) {
    out.push({
      id: 'worstTrade',
      tone: 'bad',
      title: `Worst trade: ${worstTrade.symbol} ${worstTrade.direction}`,
      body: `${(worstTrade.r_multiple ?? 0).toFixed(2)}R â€” that's a blown stop or an oversized position, not a normal loss. A single trade costing this much is a risk-management event.`,
    })
  }

  // Keep it tight: the dashboard isn't an essay.
  return out.slice(0, 7)
}
