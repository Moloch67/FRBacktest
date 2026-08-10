import { useEffect, useRef } from 'react'
import ChartView from '../components/Chart/ChartView'
import ReplayControls from '../components/ReplayControls/ReplayControls'
import SessionBar from '../components/Sessions/SessionBar'
import ChallengePanel from '../components/Challenge/ChallengePanel'
import TradePanel from '../components/TradePanel/TradePanel'
import FloatingPnL from '../components/FloatingPnL/FloatingPnL'
import { useReplayStore } from '../store/replayStore'
import { useTradeStore } from '../store/tradeStore'
import { useMarketStore } from '../store/marketStore'
import { useGamificationStore } from '../store/gamificationStore'
import { useReplayHotkeys } from '../hooks/useReplayHotkeys'

export default function ReplayPage() {
  const currentIndex = useReplayStore((s) => s.currentIndex)
  const market = useMarketStore((s) => s.market)
  const { openTrades, closeTrade } = useTradeStore()
  const prevIndexRef = useRef(currentIndex)

  useReplayHotkeys()

  // Every visit is a rep, but only once per mount.
  useEffect(() => {
    useGamificationStore.getState().track('replay')
  }, [])

  useEffect(() => {
    if (openTrades.length === 0) return
    const prevIndex = prevIndexRef.current
    prevIndexRef.current = currentIndex

    if (currentIndex <= prevIndex) return

    for (const trade of openTrades) {
      const startIdx = market.data.findIndex((d) => d.time === trade.entryTime)
      if (startIdx < 0) continue

      for (let i = prevIndex; i <= currentIndex && i < market.data.length; i++) {
        const candle = market.data[i]
        if (!candle) continue

        let hit = false
        let exitPrice = 0

        if (trade.type === 'long') {
          if (trade.stopLoss > 0 && candle.low <= trade.stopLoss) {
            hit = true
            exitPrice = trade.stopLoss
          } else if (trade.takeProfit > 0 && candle.high >= trade.takeProfit) {
            hit = true
            exitPrice = trade.takeProfit
          }
        } else {
          if (trade.stopLoss > 0 && candle.high >= trade.stopLoss) {
            hit = true
            exitPrice = trade.stopLoss
          } else if (trade.takeProfit > 0 && candle.low <= trade.takeProfit) {
            hit = true
            exitPrice = trade.takeProfit
          }
        }

        if (hit) {
          closeTrade(trade.id, exitPrice, candle.time, i - startIdx)
          break
        }
      }
    }
  }, [currentIndex, openTrades, market.data, closeTrade])

  return (
    <div className="replay-page">
      <div className="chart-area">
        <ChartView />
        <FloatingPnL />
      </div>
      <div className="right-panel">
        <SessionBar />
        <ReplayControls />
        <ChallengePanel />
        <TradePanel />
        <p className="risk-note">
          Hypothetical results — not a prediction of live performance.
        </p>
      </div>
    </div>
  )
}
