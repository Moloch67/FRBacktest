import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Cell } from 'recharts'

interface Props {
  data: { month: string; pnl: number }[]
}

export default function MonthlyPerformance({ data }: Props) {
  if (data.length === 0) return <div className="chart-empty">No data</div>

  return (
    <div className="stats-chart">
      <div className="stats-chart-title">Monthly Performance</div>
      <ResponsiveContainer width="100%" height={250}>
        <BarChart data={data}>
          <CartesianGrid strokeDasharray="3 3" stroke="#222226" />
          <XAxis dataKey="month" tick={{ fill: '#9d9da6', fontSize: 10 }} stroke="#222226" />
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
              <Cell key={idx} fill={entry.pnl >= 0 ? '#3fb950' : '#e5484d'} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}
