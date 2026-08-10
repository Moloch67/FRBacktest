import { useEffect, useRef } from 'react'
import { useTradeStore } from '../../store/tradeStore'
import { useMarketStore } from '../../store/marketStore'
import { useJournalStore } from '../../store/journalStore'
import { useSessionStore } from '../../store/sessionStore'

/**
 * Writes every newly closed trade to the journal, per the "automatic journal"
 * idea in the feature brief -- the user annotates later rather than being
 * prompted mid-replay, so logging never interrupts the session.
 *
 * Renders nothing; mounted once by AppLayout.
 */
export default function JournalAutoLogger() {
  const closedTrades = useTradeStore((s) => s.closedTrades)
  const symbol = useMarketStore((s) => s.selectedSymbol)
  const logTrade = useJournalStore((s) => s.logTrade)
  const activeSessionId = useSessionStore((s) => s.activeId)

  // Ids we've already handed to the store this mount, so a re-render between
  // the insert and its response doesn't fire a second one.
  const seen = useRef<Set<string>>(new Set())

  useEffect(() => {
    for (const trade of closedTrades) {
      if (seen.current.has(trade.id)) continue
      seen.current.add(trade.id)
      void logTrade(trade, symbol, activeSessionId)
    }
  }, [closedTrades, symbol, activeSessionId, logTrade])

  return null
}
