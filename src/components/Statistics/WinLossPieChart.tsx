import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from 'recharts'

interface Props {
  wins: number
  losses: number
}

export default function WinLossPieChart({ wins, losses }: Props) {
  const data = [
    { name: 'Wins', value: wins },
    { name: 'Losses', value: losses },
  ]

  return (
    <div className="stats-chart">
      <div className="stats-chart-title">Win / Loss</div>
      <ResponsiveContainer width="100%" height={250}>
        <PieChart>
          <Pie
            data={data}
            cx="50%"
            cy="50%"
            innerRadius={60}
            outerRadius={90}
            paddingAngle={4}
            dataKey="value"
          >
            <Cell fill="#3fb950" />
            <Cell fill="#e5484d" />
          </Pie>
          <Tooltip
            contentStyle={{
              background: '#222226',
              border: '1px solid #2e2e34',
              borderRadius: 8,
              color: '#ededf0',
            }}
          />
        </PieChart>
      </ResponsiveContainer>
    </div>
  )
}
