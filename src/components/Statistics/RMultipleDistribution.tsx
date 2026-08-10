import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Cell } from 'recharts'

interface Props {
  data: { range: string; count: number }[]
}

export default function RMultipleDistribution({ data }: Props) {
  if (data.every((d) => d.count === 0)) return <div className="chart-empty">No data</div>

  return (
    <div className="stats-chart">
      <div className="stats-chart-title">R-Multiple Distribution</div>
      <ResponsiveContainer width="100%" height={250}>
        <BarChart data={data}>
          <CartesianGrid strokeDasharray="3 3" stroke="#222226" />
          <XAxis dataKey="range" tick={{ fill: '#9d9da6', fontSize: 9 }} stroke="#222226" angle={-45} textAnchor="end" height={60} />
          <YAxis tick={{ fill: '#9d9da6', fontSize: 11 }} stroke="#222226" />
          <Tooltip
            contentStyle={{
              background: '#222226',
              border: '1px solid #2e2e34',
              borderRadius: 8,
              color: '#ededf0',
            }}
          />
          <Bar dataKey="count" radius={[3, 3, 0, 0]}>
            {data.map((entry, idx) => (
              <Cell key={idx} fill={entry.range.includes('+') ? '#3fb950' : '#e5484d'} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}
