export interface JournalEntry {
  id: string
  user_id: string
  session_id: string | null
  client_trade_id: string

  symbol: string
  direction: 'long' | 'short'
  quantity: number
  entry_price: number
  exit_price: number | null
  stop_loss: number | null
  take_profit: number | null
  entry_time: number
  exit_time: number | null
  duration: number | null
  pnl: number | null
  r_multiple: number | null

  setup: string | null
  tags: string[]
  emotion: string | null
  rating: number | null
  notes: string | null

  created_at: string
  updated_at: string
}

/** The journalling fields a user can edit after the fact. */
export type JournalAnnotation = Pick<
  JournalEntry,
  'setup' | 'tags' | 'emotion' | 'rating' | 'notes'
>

/**
 * Starting vocabularies. Free text is still allowed -- these are just the
 * one-click options, so tagging stays fast enough that people actually do it.
 */
export const SETUPS = [
  'Breakout',
  'Pullback',
  'Reversal',
  'Range',
  'Trend continuation',
  'News',
  'Other',
]

export const MISTAKE_TAGS = [
  'FOMO',
  'Revenge trade',
  'No stop',
  'Moved stop',
  'Early exit',
  'Late entry',
  'Oversized',
  'Against trend',
  'Followed plan',
]

export const EMOTIONS = ['Calm', 'Confident', 'Anxious', 'Impatient', 'Greedy', 'Frustrated']
