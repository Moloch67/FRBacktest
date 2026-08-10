import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Cell } from 'recharts'

interface Props {
  longPnL: number
  shortPnL: number
  longTrades: number
  shortTrades: number
}

export default function LongVsShortPerformance({ longPnL, shortPnL, longTrades, shortTrades }: Props) {
  const data = [
    { name: 'Long', pnl: longPnL, trades: longTrades },
    { name: 'Short', pnl: shortPnL, trades: shortTrades },
  ]

  return (
    <div className="stats-chart">
      <div className="stats-chart-title">Long vs Short</div>
      <ResponsiveContainer width="100%" height={250}>
        <BarChart data={data}>
          <CartesianGrid strokeDasharray="3 3" stroke="#222226" />
          <XAxis dataKey="name" tick={{ fill: '#9d9da6', fontSize: 12 }} stroke="#222226" />
          <YAxis tick={{ fill: '#9d9da6', fontSize: 11 }} stroke="#222226" />
          <Tooltip
            contentStyle={{
              background: '#222226',
              border: '1px solid #2e2e34',
              borderRadius: 8,
              color: '#ededf0',
            }}
          />
          <Bar dataKey="pnl" radius={[3, 3, 0, 0]}>
            {data.map((entry, idx) => (
              <Cell key={idx} fill={entry.pnl >= 0 ? '#5b8cf5' : '#f59e0b'} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
      <div className="long-short-detail">
        <span>Long: {longTrades} trades | {longPnL >= 0 ? '+' : ''}{longPnL.toFixed(2)}</span>
        <span>Short: {shortTrades} trades | {shortPnL >= 0 ? '+' : ''}{shortPnL.toFixed(2)}</span>
      </div>
    </div>
  )
}
