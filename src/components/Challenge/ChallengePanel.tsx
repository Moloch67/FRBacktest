import { useEffect, useMemo, useState } from 'react'
import { useChallengeStore, rulesOf } from '../../store/challengeStore'
import { useTradeStore } from '../../store/tradeStore'
import { useReplayStore } from '../../store/replayStore'
import { useMarketStore } from '../../store/marketStore'
import {
  BREACH_COPY,
  CHALLENGE_PRESETS,
  evaluateChallenge,
  type ChallengeRules,
} from '../../utils/propFirm'
import Icon from '../ui/Icon'

/** Live challenge tracking, or the setup form when nothing is running. */
export default function ChallengePanel() {
  const { active, error, load, start, finish, clearError } = useChallengeStore()
  const closedTrades = useTradeStore((s) => s.closedTrades)
  const openTrades = useTradeStore((s) => s.openTrades)
  const currentIndex = useReplayStore((s) => s.currentIndex)
  const market = useMarketStore((s) => s.market)

  useEffect(() => {
    void load()
  }, [load])

  const price = market.data[currentIndex]?.close ?? 0
  const floating = openTrades.reduce(
    (sum, t) =>
      sum +
      (t.type === 'long'
        ? (price - t.entryPrice) * t.quantity
        : (t.entryPrice - price) * t.quantity),
    0
  )

  const progress = useMemo(
    () => (active ? evaluateChallenge(rulesOf(active), closedTrades, floating) : null),
    [active, closedTrades, floating]
  )

  if (!active) return <ChallengeSetup onStart={start} error={error} onDismiss={clearError} />
  if (!progress) return null

  const rules = rulesOf(active)
  const over = progress.breach !== null || progress.passed

  return (
    <div className="panel challenge-panel">
      <div className="panel-head">
        <span className="panel-head-title">
          <Icon name="challenge" size={13} />
          {active.name}
        </span>
        <span className="panel-head-meta mono">
          ${rules.accountSize.toLocaleString()}
        </span>
      </div>

      {progress.breach && (
        <div className="challenge-verdict failed">
          <Icon name="alert" size={14} />
          {BREACH_COPY[progress.breach]}
        </div>
      )}
      {progress.passed && (
        <div className="challenge-verdict passed">
          <Icon name="check" size={14} />
          Target reached — challenge passed
        </div>
      )}

      <div className="challenge-equity">
        <span className="challenge-equity-label">Equity</span>
        <span
          className={`challenge-equity-value mono ${
            progress.equity >= rules.accountSize ? 'profit' : 'loss'
          }`}
        >
          ${progress.equity.toLocaleString(undefined, { maximumFractionDigits: 0 })}
        </span>
      </div>

      <Rule
        label="Profit target"
        detail={`${progress.profitPct.toFixed(2)}% of ${rules.profitTargetPct}%`}
        pct={Math.min(100, progress.profitProgress)}
        tone="good"
      />
      <Rule
        label="Daily loss"
        detail={`$${Math.max(0, progress.dailyRemaining).toLocaleString(undefined, {
          maximumFractionDigits: 0,
        })} left`}
        pct={Math.min(100, progress.dailyUsedPct)}
        tone="risk"
      />
      <Rule
        label="Max drawdown"
        detail={`$${Math.max(0, progress.drawdownRemaining).toLocaleString(undefined, {
          maximumFractionDigits: 0,
        })} left`}
        pct={Math.min(100, progress.drawdownUsedPct)}
        tone="risk"
      />

      {rules.minTradingDays > 0 && (
        <Rule
          label="Trading days"
          detail={`${progress.tradingDays} of ${rules.minTradingDays}`}
          pct={Math.min(100, (progress.tradingDays / rules.minTradingDays) * 100)}
          tone="good"
        />
      )}

      <button
        className={`challenge-end ${over ? 'primary' : ''}`}
        onClick={() =>
          void finish(
            progress.breach ? 'failed' : progress.passed ? 'passed' : 'abandoned',
            {
              finalEquity: progress.equity,
              peakEquity: progress.peakEquity,
              tradingDays: progress.tradingDays,
              breach: progress.breach,
            }
          )
        }
      >
        {progress.breach ? 'Record failure' : progress.passed ? 'Claim pass' : 'End challenge'}
      </button>
    </div>
  )
}

function Rule({
  label,
  detail,
  pct,
  tone,
}: {
  label: string
  detail: string
  pct: number
  tone: 'good' | 'risk'
}) {
  // A risk bar fills toward failure, so it goes amber then red as it approaches.
  const state = tone === 'risk' ? (pct >= 100 ? 'bad' : pct >= 70 ? 'warn' : 'ok') : 'good'

  return (
    <div className="rule">
      <div className="rule-head">
        <span className="rule-label">{label}</span>
        <span className="rule-detail mono">{detail}</span>
      </div>
      <div className="rule-track">
        <div className={`rule-fill ${state}`} style={{ width: `${Math.max(0, pct)}%` }} />
      </div>
    </div>
  )
}

function ChallengeSetup({
  onStart,
  error,
  onDismiss,
}: {
  onStart: (name: string, rules: ChallengeRules) => Promise<void>
  error: string | null
  onDismiss: () => void
}) {
  const [open, setOpen] = useState(false)
  const [presetIdx, setPresetIdx] = useState(0)
  const [rules, setRules] = useState<ChallengeRules>(CHALLENGE_PRESETS[0].rules)

  function choosePreset(i: number) {
    setPresetIdx(i)
    setRules(CHALLENGE_PRESETS[i].rules)
  }

  if (!open) {
    return (
      <button className="challenge-start" onClick={() => setOpen(true)}>
        <Icon name="challenge" size={14} />
        Start a challenge
      </button>
    )
  }

  return (
    <div className="panel challenge-panel">
      <div className="panel-head">
        <span className="panel-head-title">
          <Icon name="challenge" size={13} />
          New challenge
        </span>
        <button className="icon-btn" onClick={() => setOpen(false)} title="Cancel">
          <Icon name="close" size={13} />
        </button>
      </div>

      {error && (
        <div className="session-error">
          {error}
          <button className="session-error-x" onClick={onDismiss}>
            <Icon name="close" size={11} />
          </button>
        </div>
      )}

      <div className="preset-list">
        {CHALLENGE_PRESETS.map((p, i) => (
          <button
            key={p.name}
            className={`preset ${presetIdx === i ? 'preset-on' : ''}`}
            onClick={() => choosePreset(i)}
          >
            <span className="preset-name">{p.name}</span>
            <span className="preset-meta mono">
              ${(p.rules.accountSize / 1000).toFixed(0)}k · {p.rules.profitTargetPct}% target
            </span>
          </button>
        ))}
      </div>

      <div className="rule-inputs">
        <Field
          label="Account size"
          value={rules.accountSize}
          step={1000}
          onChange={(v) => setRules({ ...rules, accountSize: v })}
        />
        <Field
          label="Profit target %"
          value={rules.profitTargetPct}
          step={0.5}
          onChange={(v) => setRules({ ...rules, profitTargetPct: v })}
        />
        <Field
          label="Daily loss %"
          value={rules.dailyLossPct}
          step={0.5}
          onChange={(v) => setRules({ ...rules, dailyLossPct: v })}
        />
        <Field
          label="Max drawdown %"
          value={rules.maxDrawdownPct}
          step={0.5}
          onChange={(v) => setRules({ ...rules, maxDrawdownPct: v })}
        />
        <Field
          label="Min trading days"
          value={rules.minTradingDays}
          step={1}
          onChange={(v) => setRules({ ...rules, minTradingDays: v })}
        />
      </div>

      <button
        className="btn-primary"
        onClick={() => {
          void onStart(CHALLENGE_PRESETS[presetIdx].name, rules)
          setOpen(false)
        }}
      >
        Start challenge
      </button>
    </div>
  )
}

function Field({
  label,
  value,
  step,
  onChange,
}: {
  label: string
  value: number
  step: number
  onChange: (v: number) => void
}) {
  return (
    <label className="field">
      <span>{label}</span>
      <input
        type="number"
        className="trade-input"
        value={value}
        step={step}
        min={0}
        onChange={(e) => onChange(Math.max(0, parseFloat(e.target.value) || 0))}
      />
    </label>
  )
}
