import type { TradeStats } from '../../types'
import { formatCurrency, formatPercent, formatDuration } from '../../utils/format'

interface Props {
  stats: TradeStats
}

const statConfig: { key: keyof TradeStats; label: string; format: (v: any) => string }[] = [
  { key: 'totalTrades', label: 'Total Trades', format: (v) => v.toString() },
  { key: 'winningTrades', label: 'Winning Trades', format: (v) => v.toString() },
  { key: 'losingTrades', label: 'Losing Trades', format: (v) => v.toString() },
  { key: 'winRate', label: 'Win Rate', format: (v) => formatPercent(v) },
  { key: 'longTrades', label: 'Long Trades', format: (v) => v.toString() },
  { key: 'shortTrades', label: 'Short Trades', format: (v) => v.toString() },
  { key: 'avgRR', label: 'Avg R:R', format: (v) => v.toFixed(2) },
  { key: 'avgWin', label: 'Avg Win', format: (v) => formatCurrency(v) },
  { key: 'avgLoss', label: 'Avg Loss', format: (v) => formatCurrency(v) },
  { key: 'totalProfit', label: 'Total Profit', format: (v) => formatCurrency(v) },
  { key: 'netPnL', label: 'Net PnL', format: (v) => formatCurrency(v) },
  { key: 'profitFactor', label: 'Profit Factor', format: (v) => v === Infinity ? '∞' : v.toFixed(2) },
  { key: 'expectancy', label: 'Expectancy', format: (v) => formatCurrency(v) },
  { key: 'maxDrawdown', label: 'Max Drawdown', format: (v) => formatPercent(v) },
  { key: 'largestWin', label: 'Largest Win', format: (v) => formatCurrency(v) },
  { key: 'largestLoss', label: 'Largest Loss', format: (v) => formatCurrency(v) },
  { key: 'avgTradeDuration', label: 'Avg Duration', format: (v) => formatDuration(Math.round(v)) },
  { key: 'consecutiveWins', label: 'Consecutive Wins', format: (v) => v.toString() },
  { key: 'consecutiveLosses', label: 'Consecutive Losses', format: (v) => v.toString() },
]

export default function StatsCards({ stats }: Props) {
  return (
    <div className="stats-grid">
      {statConfig.map((cfg) => (
        <div key={cfg.key} className="stat-card">
          <div className="stat-label">{cfg.label}</div>
          <div className="stat-value">{cfg.format(stats[cfg.key])}</div>
        </div>
      ))}
    </div>
  )
}
