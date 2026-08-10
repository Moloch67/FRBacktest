import { useMemo } from 'react'
import { useGamificationStore } from '../../store/gamificationStore'
import { dayKey } from '../../utils/gamification'

const WEEKS = 16
const DAYS_PER_WEEK = 7

interface Cell {
  key: string
  count: number
  /** 0..4 bucket for colour intensity. */
  bucket: number
}

/**
 * GitHub-style activity heatmap for the last 16 weeks. Each cell is one day,
 * darker = more actions logged that day.
 */
export default function ActivityHeatmap() {
  const activeDays = useGamificationStore((s) => s.activeDays)

  const cells = useMemo(() => {
    const today = new Date()
    // Align the grid so the final column ends on today (column = week).
    const offset = (today.getDay() + 6) % 7 // Monday-first
    const start = new Date(today)
    start.setDate(start.getDate() - offset - (WEEKS - 1) * 7)

    const counts = Object.values(activeDays)
    const max = Math.max(1, ...counts)

    const out: Cell[] = []
    for (let i = 0; i < WEEKS * DAYS_PER_WEEK; i++) {
      const d = new Date(start)
      d.setDate(start.getDate() + i)
      const key = dayKey(d.getTime())
      const count = activeDays[key] ?? 0
      out.push({
        key,
        count,
        bucket: count === 0 ? 0 : Math.min(4, 1 + Math.floor((count / max) * 4)),
      })
    }
    return out
  }, [activeDays])

  const activeDaysCount = Object.keys(activeDays).length

  return (
    <div className="heatmap">
      {cells.map((c) => (
        <div
          key={c.key}
          className={`heat-cell b${c.bucket}`}
          title={`${c.key}: ${c.count} action${c.count === 1 ? '' : 's'}`}
        />
      ))}
      <span className="heatmap-meta">
        <span>{activeDaysCount} active days</span>
        <span className="heatmap-legend" title="Less to more activity per day">
          <span />
          <span className="b1" />
          <span className="b4" />
        </span>
      </span>
    </div>
  )
}
