import type { EquityPoint } from '../../types'
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts'

interface Props {
  data: EquityPoint[]
}

export default function EquityCurveChart({ data }: Props) {
  if (data.length === 0) return <div className="chart-empty">No trades yet</div>

  const chartData = data.map((d) => ({
    t: new Date(d.time).toLocaleDateString(),
    equity: d.equity,
  }))

  return (
    <div className="stats-chart">
      <div className="stats-chart-title">Equity Curve</div>
      <ResponsiveContainer width="100%" height={300}>
        <LineChart data={chartData}>
          <CartesianGrid strokeDasharray="3 3" stroke="#222226" />
          <XAxis dataKey="t" tick={{ fill: '#9d9da6', fontSize: 11 }} stroke="#222226" />
          <YAxis tick={{ fill: '#9d9da6', fontSize: 11 }} stroke="#222226" />
          <Tooltip
            contentStyle={{
              background: '#222226',
              border: '1px solid #2e2e34',
              borderRadius: 8,
              color: '#ededf0',
            }}
          />
          <Line type="monotone" dataKey="equity" stroke="#5b8cf5" strokeWidth={2} dot={false} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}
