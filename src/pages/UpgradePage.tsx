import { PLAN_ORDER, PLANS } from '../config/plans'
import { usePlan } from '../store/authStore'

export default function UpgradePage() {
  const current = usePlan()

  return (
    <div className="upgrade-page">
      <header className="upgrade-header">
        <h1>Plans</h1>
        <p>You're on the {PLANS[current].name} plan.</p>
      </header>

      <div className="plan-grid">
        {PLAN_ORDER.map((id) => {
          const plan = PLANS[id]
          const isCurrent = id === current
          return (
            <div key={id} className={`plan-card ${isCurrent ? 'current' : ''}`}>
              <div className="plan-card-name">{plan.name}</div>
              <div className="plan-card-price">{plan.price}</div>
              <p className="plan-card-blurb">{plan.blurb}</p>
              <ul className="plan-card-features">
                {plan.highlights.map((h) => (
                  <li key={h}>{h}</li>
                ))}
              </ul>
              <button className="plan-card-cta" disabled>
                {isCurrent ? 'Current plan' : 'Coming soon'}
              </button>
            </div>
          )
        })}
      </div>

      <p className="upgrade-note">
        Checkout isn't wired up yet. For now an admin can set your plan manually.
      </p>
    </div>
  )
}
