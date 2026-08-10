import { useNavigate } from 'react-router-dom'
import { useGamificationStore, type GamificationStore } from '../../store/gamificationStore'
import Icon from '../ui/Icon'

interface Check {
  label: string
  done: (s: GamificationStore) => boolean
  link: string
}

const CHECKS: Check[] = [
  { label: 'Run your first replay', done: (s) => s.replays >= 1, link: '/replay' },
  { label: 'Place a trade with a stop', done: (s) => s.tradesPlaced >= 1, link: '/replay' },
  { label: 'Close a trade', done: (s) => s.tradesClosed >= 1, link: '/replay' },
  { label: 'Tag a journal entry', done: (s) => s.journalTags >= 1, link: '/journal' },
  { label: 'Save a session', done: (s) => s.sessionsSaved >= 1, link: '/replay' },
  { label: 'Start a challenge', done: (s) => s.challengesStarted >= 1, link: '/replay' },
  { label: 'Pass a challenge', done: (s) => s.challengesPassed >= 1, link: '/replay' },
]

/** First-run checklist. Renders nothing once everything is done. */
export default function OnboardingChecklist({ className = '' }: { className?: string }) {
  const navigate = useNavigate()
  const store = useGamificationStore()
  const done = CHECKS.filter((c) => c.done(store)).length
  if (done === CHECKS.length) return null

  return (
    <section className={`panel ${className}`.trim()}>
      <div className="panel-head">
        <span className="panel-head-title">
          <Icon name="flag" size={13} />
          Getting started
        </span>
        <span className="panel-head-meta">
          {done} / {CHECKS.length}
        </span>
      </div>

      <div className="check-list">
        {CHECKS.map((c) => {
          const ok = c.done(store)
          return (
            <button
              key={c.label}
              className={`check-item ${ok ? 'done' : ''}`}
              onClick={() => navigate(c.link)}
            >
              <span className={`check-box ${ok ? 'on' : ''}`}>
                {ok && <Icon name="check" size={11} />}
              </span>
              <span className="check-label">{c.label}</span>
            </button>
          )
        })}
      </div>
    </section>
  )
}
