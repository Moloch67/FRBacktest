import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import {
  BADGE_BY_ID,
  earnedBadges,
  levelFromXp,
  longestStreak,
  currentStreak,
  dayKey,
  EVENT_XP,
  type TrackerStats,
} from '../utils/gamification'
import { useNotificationStore } from './notificationStore'

export type GamificationEvent =
  | 'replay'
  | 'tradePlaced'
  | 'tradeClosed'
  | 'journalTagged'
  | 'sessionSaved'
  | 'challengeStarted'
  | 'challengePassed'
  | 'challengeFailed'
  | 'scannerRun'
  | 'portfolioRun'

export interface GamificationStore extends TrackerStats {
  /** Cumulative XP -- level and progress are derived from this. */
  xp: number
  /** Current run of wins, used to update bestWinStreak. */
  currentWinStreak: number
  /** Activity count per local day, for the streak + heatmap. */
  activeDays: Record<string, number>

  track: (event: GamificationEvent, extra?: { win?: boolean; tags?: string[] }) => void
}

const initial: GamificationStore = {
  xp: 0,
  currentWinStreak: 0,
  activeDays: {},

  replays: 0,
  tradesPlaced: 0,
  tradesClosed: 0,
  wins: 0,
  losses: 0,
  journalTags: 0,
  sessionsSaved: 0,
  challengesStarted: 0,
  challengesPassed: 0,
  challengesFailed: 0,
  scannerRuns: 0,
  portfolioRuns: 0,
  bestWinStreak: 0,
  bestStreakDays: 0,
  tags: {},
  level: 1,
  badges: [],

  track: () => {},
}

export const useGamificationStore = create<GamificationStore>()(
  persist(
    (set, get) => ({
      ...initial,

      track: (event, extra) => {
        const s = get()
        const today = dayKey()

        const next: GamificationStore = {
          ...s,
          xp: s.xp + (EVENT_XP[event] ?? 0),
          activeDays: {
            ...s.activeDays,
            [today]: (s.activeDays[today] ?? 0) + 1,
          },
        }

        if (event === 'tradeClosed' && extra) {
          next.tradesClosed = s.tradesClosed + 1
          if (extra.win) {
            next.wins = s.wins + 1
            next.currentWinStreak = s.currentWinStreak + 1
            next.bestWinStreak = Math.max(s.bestWinStreak, next.currentWinStreak)
          } else {
            next.losses = s.losses + 1
            next.currentWinStreak = 0
          }
        } else if (event === 'journalTagged' && extra?.tags) {
          next.journalTags = s.journalTags + 1
          const tags = { ...s.tags }
          for (const t of extra.tags) tags[t] = (tags[t] ?? 0) + 1
          next.tags = tags
        } else {
          // Plain counters -- every remaining event maps to one stat.
          switch (event) {
            case 'replay': next.replays = s.replays + 1; break
            case 'tradePlaced': next.tradesPlaced = s.tradesPlaced + 1; break
            case 'sessionSaved': next.sessionsSaved = s.sessionsSaved + 1; break
            case 'challengeStarted': next.challengesStarted = s.challengesStarted + 1; break
            case 'challengePassed': next.challengesPassed = s.challengesPassed + 1; break
            case 'challengeFailed': next.challengesFailed = s.challengesFailed + 1; break
            case 'scannerRun': next.scannerRuns = s.scannerRuns + 1; break
            case 'portfolioRun': next.portfolioRuns = s.portfolioRuns + 1; break
          }
        }

        next.bestStreakDays = Math.max(s.bestStreakDays, longestStreak(next.activeDays))
        next.level = levelFromXp(next.xp).level

        // New badges -> notify, so the bell has a reason to exist.
        const earned = earnedBadges(next)
        if (earned.length > 0) {
          next.badges = [...s.badges, ...earned.map((b) => b.id)]
          const notify = useNotificationStore.getState().notify
          for (const badge of earned) {
            notify({
              icon: (BADGE_BY_ID[badge.id]?.icon ?? 'trophy') as 'trophy',
              title: `Badge: ${badge.name}`,
              body: badge.description,
              link: '/progress',
            })
          }
        }

        set(next)
      },
    }),
    { name: 'frb:gamification' }
  )
)

/** Convenience hook: today's login streak. */
export function useStreak(): number {
  return useGamificationStore((s) => currentStreak(s.activeDays))
}
