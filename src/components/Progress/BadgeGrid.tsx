import { useGamificationStore } from '../../store/gamificationStore'
import { BADGES, type BadgeDef } from '../../utils/gamification'
import Icon from '../ui/Icon'

/** All badges, earned ones lit up and the rest shown as locked silhouettes. */
export default function BadgeGrid() {
  const earned = useGamificationStore((s) => s.badges)
  const earnedSet = new Set(earned)

  return (
    <section className="panel">
      <div className="panel-head">
        <span className="panel-head-title">
          <Icon name="trophy" size={13} />
          Badges
        </span>
        <span className="panel-head-meta">
          {earned.length} / {BADGES.length} earned
        </span>
      </div>

      <div className="badge-grid">
        {BADGES.map((b) => (
          <BadgeTile key={b.id} badge={b} earned={earnedSet.has(b.id)} />
        ))}
      </div>
    </section>
  )
}

function BadgeTile({ badge, earned }: { badge: BadgeDef; earned: boolean }) {
  return (
    <div
      className={`badge-tile ${earned ? 'earned' : 'locked'}`}
      title={earned ? badge.description : `Locked — ${badge.description}`}
    >
      <span className="badge-tile-icon">
        <Icon name={(badge.icon as never) ?? 'trophy'} size={16} />
      </span>
      <span className="badge-tile-name">{badge.name}</span>
    </div>
  )
}
