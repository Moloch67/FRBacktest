import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useSessionStore } from '../../store/sessionStore'
import { useTradeStore } from '../../store/tradeStore'
import { usePlan } from '../../store/authStore'
import { planConfig } from '../../config/plans'
import Icon from '../ui/Icon'

/**
 * Save / load / switch backtest sessions. Lives above the replay controls so
 * saving is one click from where the work happens.
 */
export default function SessionBar() {
  const {
    sessions, activeId, saving, error, limitHit,
    load, save, update, open, remove, clearError,
  } = useSessionStore()
  const trades = useTradeStore((s) => s.trades)
  const clearTrades = useTradeStore((s) => s.clearTrades)
  const plan = usePlan()
  const cap = planConfig(plan).maxSessions

  const [naming, setNaming] = useState(false)
  const [name, setName] = useState('')
  const [listOpen, setListOpen] = useState(false)

  useEffect(() => {
    void load()
  }, [load])

  const active = sessions.find((s) => s.id === activeId) ?? null

  async function handleSave() {
    await save(name)
    if (!useSessionStore.getState().error) {
      setNaming(false)
      setName('')
    }
  }

  return (
    <div className="session-bar">
      <div className="session-bar-top">
        <button
          className="session-current"
          onClick={() => setListOpen((v) => !v)}
          title="Switch session"
        >
          <span className="session-current-name">
            {active ? active.name : 'Unsaved session'}
          </span>
          <Icon name="chevronDown" size={13} className={`session-caret ${listOpen ? 'flip' : ''}`} />
        </button>

        {active ? (
          <button
            className="session-btn"
            onClick={() => void update()}
            disabled={saving}
            title="Overwrite this session with the current state"
          >
            {saving ? '…' : 'Save'}
          </button>
        ) : (
          <button
            className="session-btn"
            onClick={() => setNaming(true)}
            disabled={trades.length === 0}
            title={trades.length === 0 ? 'Place a trade first' : 'Save this session'}
          >
            Save
          </button>
        )}
      </div>

      {naming && (
        <div className="session-name-row">
          <input
            className="trade-input"
            autoFocus
            placeholder="Session name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') void handleSave()
              if (e.key === 'Escape') setNaming(false)
            }}
          />
          <button className="session-btn primary" onClick={() => void handleSave()}>
            {saving ? '…' : 'Save'}
          </button>
        </div>
      )}

      {error && (
        <div className="session-error">
          {limitHit ? (
            <>
              {planConfig(plan).name} plan allows {cap} saved sessions.{' '}
              <Link to="/upgrade">See plans</Link>
            </>
          ) : (
            error
          )}
          <button className="session-error-x" onClick={clearError}>
            <Icon name="close" size={11} />
          </button>
        </div>
      )}

      {listOpen && (
        <div className="session-list">
          <button
            className="session-item new"
            onClick={() => {
              clearTrades()
              useSessionStore.setState({ activeId: null })
              setListOpen(false)
            }}
          >
            <Icon name="plus" size={13} /> New session
          </button>

          {sessions.length === 0 ? (
            <div className="session-empty">No saved sessions yet</div>
          ) : (
            sessions.map((s) => (
              <div
                key={s.id}
                className={`session-item ${s.id === activeId ? 'active' : ''}`}
              >
                <button
                  className="session-item-main"
                  onClick={() => {
                    void open(s.id)
                    setListOpen(false)
                  }}
                >
                  <span className="session-item-name">{s.name}</span>
                  <span className="session-item-meta">
                    {s.symbol} · {(s.trades ?? []).length} trades
                  </span>
                </button>
                <button
                  className="session-item-del"
                  title="Delete session"
                  onClick={() => void remove(s.id)}
                >
                  <Icon name="trash" size={13} />
                </button>
              </div>
            ))
          )}

          {cap >= 0 && (
            <div className="session-cap">
              {sessions.length} / {cap} used on {planConfig(plan).name}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
