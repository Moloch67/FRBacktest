import type { TradeStats } from '../../types'
import { formatCurrency, formatPercent, formatDuration, formatNumber } from '../../utils/format'

interface Props {
  stats: TradeStats
}

const statConfig: { key: keyof TradeStats; label: string; format: (v: any) => string; tone?: 'good' | 'bad' }[] = [
  { key: 'totalTrades', label: 'Total Trades', format: (v) => v.toString() },
  { key: 'winningTrades', label: 'Winning Trades', format: (v) => v.toString(), tone: 'good' },
  { key: 'losingTrades', label: 'Losing Trades', format: (v) => v.toString(), tone: 'bad' },
  { key: 'winRate', label: 'Win Rate', format: (v) => formatPercent(v), tone: 'good' },
  { key: 'longTrades', label: 'Long Trades', format: (v) => v.toString() },
  { key: 'shortTrades', label: 'Short Trades', format: (v) => v.toString() },
  { key: 'avgRR', label: 'Avg R:R', format: (v) => formatNumber(v), tone: 'good' },
  { key: 'avgWin', label: 'Avg Win', format: (v) => formatCurrency(v), tone: 'good' },
  { key: 'avgLoss', label: 'Avg Loss', format: (v) => formatCurrency(v), tone: 'bad' },
  { key: 'totalProfit', label: 'Total Profit', format: (v) => formatCurrency(v), tone: 'good' },
  { key: 'netPnL', label: 'Net PnL', format: (v) => formatCurrency(v) },
  { key: 'profitFactor', label: 'Profit Factor', format: (v) => formatNumber(v), tone: 'good' },
  { key: 'expectancy', label: 'Expectancy', format: (v) => formatCurrency(v) },
  { key: 'maxDrawdown', label: 'Max Drawdown', format: (v) => formatPercent(v), tone: 'bad' },
  { key: 'largestWin', label: 'Largest Win', format: (v) => formatCurrency(v), tone: 'good' },
  { key: 'largestLoss', label: 'Largest Loss', format: (v) => formatCurrency(v), tone: 'bad' },
  { key: 'avgTradeDuration', label: 'Avg Duration', format: (v) => formatDuration(Math.round(v)) },
  { key: 'consecutiveWins', label: 'Consecutive Wins', format: (v) => v.toString(), tone: 'good' },
  { key: 'consecutiveLosses', label: 'Consecutive Losses', format: (v) => v.toString(), tone: 'bad' },
]

export default function StatsCards({ stats }: Props) {
  return (
    <div className="stats-grid">
      {statConfig.map((cfg) => {
        const value = stats[cfg.key]
        let tone = cfg.tone
        if (!tone && (cfg.key === 'netPnL' || cfg.key === 'expectancy')) {
          tone = (value as number) >= 0 ? 'good' : 'bad'
        }
        return (
          <div key={cfg.key} className={`stat-card${tone ? ` tone-${tone}` : ''}`}>
            <div className="stat-label">{cfg.label}</div>
            <div className="stat-value">{cfg.format(value)}</div>
          </div>
        )
      })}
    </div>
  )
}
