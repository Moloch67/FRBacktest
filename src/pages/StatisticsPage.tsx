import { useTradeStore } from '../store/tradeStore'
import { usePlan } from '../store/authStore'
import { hasFeature } from '../config/plans'
import { computeStats, computeEquityCurve, getMonthlyPerformance, getDailyPerformance, getRMultipleDistribution } from '../utils/stats'
import { exportTradesCsv } from '../utils/export'
import StatsCards from '../components/Statistics/StatsCards'
import EquityCurveChart from '../components/Statistics/EquityCurveChart'
import WinLossPieChart from '../components/Statistics/WinLossPieChart'
import MonthlyPerformance from '../components/Statistics/MonthlyPerformance'
import DailyPerformance from '../components/Statistics/DailyPerformance'
import LongVsShortPerformance from '../components/Statistics/LongVsShortPerformance'
import RMultipleDistribution from '../components/Statistics/RMultipleDistribution'
import Icon from '../components/ui/Icon'

export default function StatisticsPage() {
  const trades = useTradeStore((s) => s.trades)
  const closedTrades = useTradeStore((s) => s.closedTrades)
  const plan = usePlan()
  const stats = computeStats(trades)
  const equity = computeEquityCurve(trades)
  const monthly = getMonthlyPerformance(trades)
  const daily = getDailyPerformance(trades)
  const rMultipleDist = getRMultipleDistribution(trades)

  const longPnL = closedTrades
    .filter((t) => t.type === 'long')
    .reduce((s, t) => s + (t.pnl ?? 0), 0)
  const shortPnL = closedTrades
    .filter((t) => t.type === 'short')
    .reduce((s, t) => s + (t.pnl ?? 0), 0)

  const longCount = closedTrades.filter((t) => t.type === 'long').length
  const shortCount = closedTrades.filter((t) => t.type === 'short').length

  return (
    <div className="statistics-page">
      <div className="page-header">
        <h1>Performance Statistics</h1>
        <div className="page-header-actions">
          <button
            className="btn-secondary"
            disabled={!hasFeature(plan, 'exportCsv') || closedTrades.length === 0}
            title={
              hasFeature(plan, 'exportCsv')
                ? 'Download all closed trades as CSV'
                : 'CSV export is a Pro feature'
            }
            onClick={() => exportTradesCsv(closedTrades)}
          >
            <Icon name="download" size={13} />
            Export CSV
          </button>
          <button className="btn-clear" onClick={() => useTradeStore.getState().clearTrades()}>
            Clear All Trades
          </button>
        </div>
      </div>

      <StatsCards stats={stats} />

      <div className="charts-row">
        <EquityCurveChart data={equity} />
        <WinLossPieChart wins={stats.winningTrades} losses={stats.losingTrades} />
      </div>

      <div className="charts-row">
        <MonthlyPerformance data={monthly} />
        <DailyPerformance data={daily} />
      </div>

      <div className="charts-row">
        <LongVsShortPerformance
          longPnL={longPnL}
          shortPnL={shortPnL}
          longTrades={longCount}
          shortTrades={shortCount}
        />
        <RMultipleDistribution data={rMultipleDist} />
      </div>
    </div>
  )
}
