import type { TradeStats } from '../../types'
import { formatCurrency, formatPercent, formatDuration, formatNumber } from '../../utils/format'
import Icon, { type IconName } from '../ui/Icon'

interface Props {
  stats: TradeStats
}

const statConfig: {
  key: keyof TradeStats
  label: string
  format: (v: any) => string
  tone?: 'good' | 'bad'
  icon: IconName
}[] = [
  { key: 'totalTrades', label: 'Total Trades', format: (v) => v.toString(), icon: 'journal' },
  { key: 'winningTrades', label: 'Winning Trades', format: (v) => v.toString(), tone: 'good', icon: 'trendUp' },
  { key: 'losingTrades', label: 'Losing Trades', format: (v) => v.toString(), tone: 'bad', icon: 'trendDown' },
  { key: 'winRate', label: 'Win Rate', format: (v) => formatPercent(v), tone: 'good', icon: 'target' },
  { key: 'longTrades', label: 'Long Trades', format: (v) => v.toString(), icon: 'arrowUpRight' },
  { key: 'shortTrades', label: 'Short Trades', format: (v) => v.toString(), icon: 'arrowDownRight' },
  { key: 'avgRR', label: 'Avg R:R', format: (v) => formatNumber(v), tone: 'good', icon: 'stats' },
  { key: 'avgWin', label: 'Avg Win', format: (v) => formatCurrency(v), tone: 'good', icon: 'arrowUp' },
  { key: 'avgLoss', label: 'Avg Loss', format: (v) => formatCurrency(v), tone: 'bad', icon: 'arrowDown' },
  { key: 'totalProfit', label: 'Total Profit', format: (v) => formatCurrency(v), tone: 'good', icon: 'flame' },
  { key: 'netPnL', label: 'Net PnL', format: (v) => formatCurrency(v), icon: 'trendUp' },
  { key: 'profitFactor', label: 'Profit Factor', format: (v) => formatNumber(v), tone: 'good', icon: 'trophy' },
  { key: 'expectancy', label: 'Expectancy', format: (v) => formatCurrency(v), icon: 'sparkles' },
  { key: 'maxDrawdown', label: 'Max Drawdown', format: (v) => formatPercent(v), tone: 'bad', icon: 'alert' },
  { key: 'largestWin', label: 'Largest Win', format: (v) => formatCurrency(v), tone: 'good', icon: 'star' },
  { key: 'largestLoss', label: 'Largest Loss', format: (v) => formatCurrency(v), tone: 'bad', icon: 'flag' },
  { key: 'avgTradeDuration', label: 'Avg Duration', format: (v) => formatDuration(Math.round(v)), icon: 'clock' },
  { key: 'consecutiveWins', label: 'Consecutive Wins', format: (v) => v.toString(), tone: 'good', icon: 'check' },
  { key: 'consecutiveLosses', label: 'Consecutive Losses', format: (v) => v.toString(), tone: 'bad', icon: 'close' },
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
            <div className="stat-card-top">
              <span className={`stat-card-icon${tone ? ` ${tone}` : ''}`}>
                <Icon name={cfg.icon} size={13} />
              </span>
              <div className="stat-label">{cfg.label}</div>
            </div>
            <div className="stat-value">{cfg.format(value)}</div>
          </div>
        )
      })}
    </div>
  )
}
