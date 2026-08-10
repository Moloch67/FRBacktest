import { useMemo } from 'react'
import { analyze, type Insight } from '../../utils/insights'
import type { JournalEntry } from '../../types/journal'
import Icon from '../ui/Icon'

interface Props {
  entries: JournalEntry[]
}

/**
 * Journal analysis: pattern counting over the user's own trades. Shown on the
 * journal page so the loop is tag -> see the pattern -> change one thing.
 */
export default function InsightsPanel({ entries }: Props) {
  const insights = useMemo(() => analyze(entries), [entries])

  if (insights.length === 0) {
    if (entries.length < 3) return null
    return (
      <section className="panel">
        <div className="panel-head">
          <span className="panel-head-title">
            <Icon name="sparkles" size={13} />
            Insights
          </span>
        </div>
        <p className="mc-explain">
          Nothing worth calling out yet — your edges are evenly spread. Tag
          more setups and mistakes and patterns start showing up here.
        </p>
      </section>
    )
  }

  return (
    <section className="panel">
      <div className="panel-head">
        <span className="panel-head-title">
          <Icon name="sparkles" size={13} />
          Insights
        </span>
        <span className="panel-head-meta">computed from your journal</span>
      </div>

      <div className="insight-list">
        {insights.map((ins) => (
          <InsightRow key={ins.id} insight={ins} />
        ))}
      </div>

      <p className="mc-note">
        This is pattern counting over your own entries — not a forecast and not
        financial advice. Treat each line as a question to check, not a verdict.
      </p>
    </section>
  )
}

function InsightRow({ insight }: { insight: Insight }) {
  const icon = insight.tone === 'good' ? 'check' : insight.tone === 'bad' ? 'alert' : 'flag'
  return (
    <div className={`insight ${insight.tone}`}>
      <span className="insight-icon">
        <Icon name={icon} size={13} />
      </span>
      <div>
        <div className="insight-title">{insight.title}</div>
        <div className="insight-body">{insight.body}</div>
      </div>
    </div>
  )
}
