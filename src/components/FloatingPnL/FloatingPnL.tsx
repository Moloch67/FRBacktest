import { useTradeStore } from '../../store/tradeStore'
import { useReplayStore } from '../../store/replayStore'
import { useMarketStore } from '../../store/marketStore'
import { formatCurrency } from '../../utils/format'

export default function FloatingPnL() {
  const openTrades = useTradeStore((s) => s.openTrades)
  const closedTrades = useTradeStore((s) => s.closedTrades)
  const currentIndex = useReplayStore((s) => s.currentIndex)
  const market = useMarketStore((s) => s.market)
  const currentCandle = market.data[currentIndex]

  if (openTrades.length === 0) return null

  const currentPrice = currentCandle?.close ?? 0
  const totalPnL = openTrades.reduce((sum, t) => {
    const pnl = t.type === 'long'
      ? (currentPrice - t.entryPrice) * t.quantity
      : (t.entryPrice - currentPrice) * t.quantity
    return sum + pnl
  }, 0)

  const closedPnL = closedTrades.reduce((s, t) => s + (t.pnl ?? 0), 0)

  return (
    <div className={`floating-pnl ${totalPnL >= 0 ? 'profit' : 'loss'}`}>
      <div className="pnl-label">Floating PnL</div>
      <div className="pnl-value">{formatCurrency(totalPnL)}</div>
      <div className="pnl-sub">Closed: {formatCurrency(closedPnL)}</div>
    </div>
  )
}
