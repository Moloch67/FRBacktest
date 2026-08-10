/**
 * Level curve, XP grants, and badge definitions for the progress layer.
 *
 * The idea (from the engagement research in the feature brief): small, honest
 * rewards for things that are already good practice -- running replays, closing
 * trades with a stop, tagging the journal, finishing a challenge. Nothing here
 * can be bought and nothing depends on luck.
 */

export const EVENT_XP: Record<string, number> = {
  replay: 10,
  tradePlaced: 5,
  tradeClosed: 10,
  journalTagged: 15,
  sessionSaved: 15,
  challengeStarted: 25,
  challengePassed: 100,
  challengeFailed: 20,
  scannerRun: 5,
  portfolioRun: 10,
}

export interface LevelInfo {
  level: number
  /** XP earned within the current level. */
  into: number
  /** Total XP needed to reach the next level. */
  needed: number
  /** 0..1 progress through the current level. */
  progress: number
}

/**
 * Level n costs 150 + 50 * (n - 1), cumulative. That keeps early levels
 * snappy (a few actions each) and stretches the tail out.
 */
export function levelFromXp(xp: number): LevelInfo {
  let level = 1
  let remaining = xp
  let cost = 150
  while (remaining >= cost) {
    remaining -= cost
    level += 1
    cost = 150 + 50 * (level - 1)
  }
  return { level, into: remaining, needed: cost, progress: remaining / cost }
}

export interface TrackerStats {
  replays: number
  tradesPlaced: number
  tradesClosed: number
  wins: number
  losses: number
  journalTags: number
  sessionsSaved: number
  challengesStarted: number
  challengesPassed: number
  challengesFailed: number
  scannerRuns: number
  portfolioRuns: number
  bestWinStreak: number
  /** Longest daily-active streak in days. */
  bestStreakDays: number
  /** Tag usage, so "FOMO" badges can be earned honestly. */
  tags: Record<string, number>
  level: number
  badges: string[]
}

export interface BadgeDef {
  id: string
  name: string
  description: string
  /** Matches an icon name; falls back to 'trophy'. */
  icon: string
}

export const BADGES: BadgeDef[] = [
  { id: 'first_replay', name: 'First replay', description: 'Run your first replay session.', icon: 'replay' },
  { id: 'first_trade', name: 'First trade', description: 'Place your first trade.', icon: 'target' },
  { id: 'first_win', name: 'First winner', description: 'Close a trade in profit.', icon: 'check' },
  { id: 'first_journal', name: 'First write-up', description: 'Tag your first journal entry.', icon: 'journal' },
  { id: 'session_saver', name: 'Session saver', description: 'Save your first replay session.', icon: 'save' },
  { id: 'challenge_started', name: 'Challenge accepted', description: 'Start a prop-firm challenge.', icon: 'challenge' },
  { id: 'challenge_passed', name: 'Funded', description: 'Pass a prop-firm challenge.', icon: 'trophy' },
  { id: 'win_streak_3', name: 'Three in a row', description: 'Win 3 trades in a row.', icon: 'flame' },
  { id: 'streak_7', name: 'Week-long habit', description: 'Log in on 7 consecutive days.', icon: 'flame' },
  { id: 'trade_10', name: 'Getting reps in', description: 'Place 10 trades.', icon: 'target' },
  { id: 'trade_50', name: 'Fifty reps', description: 'Place 50 trades.', icon: 'target' },
  { id: 'journal_10', name: 'Writer', description: 'Annotate 10 journal entries.', icon: 'journal' },
  { id: 'level_5', name: 'Level 5', description: 'Reach level 5.', icon: 'trophy' },
  { id: 'level_10', name: 'Level 10', description: 'Reach level 10.', icon: 'trophy' },
  { id: 'tagged_fomo', name: 'FOMO — noted', description: 'Honestly tag a trade as FOMO.', icon: 'alert' },
  { id: 'day_streak_3', name: 'Three-day run', description: 'Keep a 3-day login streak.', icon: 'flame' },
]

export const BADGE_BY_ID = Object.fromEntries(BADGES.map((b) => [b.id, b]))

/** Every badge whose condition is met. Re-evaluated after each tracked event. */
export function earnedBadges(stats: TrackerStats): BadgeDef[] {
  const has = (id: string) => stats.badges.includes(id)
  const out: BadgeDef[] = []

  const add = (id: string, cond: boolean) => {
    if (cond && !has(id)) {
      const def = BADGE_BY_ID[id]
      if (def) out.push(def)
    }
  }

  add('first_replay', stats.replays >= 1)
  add('first_trade', stats.tradesPlaced >= 1)
  add('first_win', stats.wins >= 1)
  add('first_journal', stats.journalTags >= 1)
  add('session_saver', stats.sessionsSaved >= 1)
  add('challenge_started', stats.challengesStarted >= 1)
  add('challenge_passed', stats.challengesPassed >= 1)
  add('win_streak_3', stats.bestWinStreak >= 3)
  add('streak_7', stats.bestStreakDays >= 7)
  add('trade_10', stats.tradesPlaced >= 10)
  add('trade_50', stats.tradesPlaced >= 50)
  add('journal_10', stats.journalTags >= 10)
  add('level_5', stats.level >= 5)
  add('level_10', stats.level >= 10)
  add('tagged_fomo', (stats.tags['FOMO'] ?? 0) >= 1)
  add('day_streak_3', stats.bestStreakDays >= 3)

  return out
}

/** Daily activity key, local time -- "did I show up today". */
export function dayKey(ts = Date.now()): string {
  const d = new Date(ts)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

/** Consecutive days up to and including `today` in a set of active days. */
export function currentStreak(activeDays: Record<string, number>): number {
  let streak = 0
  let cursor = new Date()
  // A day is only "kept" if it has activity. If today is empty but yesterday
  // wasn't, count from yesterday so a streak isn't killed by being offline.
  if (!activeDays[dayKey(cursor.getTime())]) {
    cursor.setDate(cursor.getDate() - 1)
    if (!activeDays[dayKey(cursor.getTime())]) return 0
  }
  while (activeDays[dayKey(cursor.getTime())]) {
    streak += 1
    cursor.setDate(cursor.getDate() - 1)
  }
  return streak
}

/** Longest run of active days anywhere in the record. */
export function longestStreak(activeDays: Record<string, number>): number {
  const days = Object.keys(activeDays).sort()
  let best = 0
  let run = 0
  let prev: Date | null = null
  for (const key of days) {
    const d = new Date(`${key}T00:00:00`)
    if (prev && d.getTime() - prev.getTime() === 86_400_000) run += 1
    else run = 1
    best = Math.max(best, run)
    prev = d
  }
  return best
}
