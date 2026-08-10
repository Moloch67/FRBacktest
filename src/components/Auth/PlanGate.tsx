import { Link } from 'react-router-dom'
import { usePlan } from '../../store/authStore'
import Icon from '../ui/Icon'
import { hasFeature, requiredPlanFor, planConfig, type PlanConfig } from '../../config/plans'

interface Props {
  feature: keyof PlanConfig['features']
  children: React.ReactNode
  /** Render this instead of the default upsell when locked. */
  fallback?: React.ReactNode
}

/** Shows `children` if the current plan includes `feature`, else an upsell. */
export default function PlanGate({ feature, children, fallback }: Props) {
  const plan = usePlan()

  if (hasFeature(plan, feature)) return <>{children}</>
  if (fallback) return <>{fallback}</>

  const needed = planConfig(requiredPlanFor(feature))

  return (
    <div className="plan-gate">
      <div className="plan-gate-card">
        <div className="plan-gate-lock"><Icon name="lock" size={20} /></div>
        <h2>Available on {needed.name}</h2>
        <p>{needed.blurb}</p>
        <ul className="plan-gate-list">
          {needed.highlights.map((h) => (
            <li key={h}>{h}</li>
          ))}
        </ul>
        <Link className="plan-gate-cta" to="/upgrade">
          See plans
        </Link>
      </div>
    </div>
  )
}
