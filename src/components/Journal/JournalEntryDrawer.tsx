import { useEffect, useState } from 'react'
import { useJournalStore } from '../../store/journalStore'
import { EMOTIONS, MISTAKE_TAGS, SETUPS, type JournalEntry } from '../../types/journal'
import { formatCurrency, formatDate, formatTime } from '../../utils/format'
import Icon from '../ui/Icon'

interface Props {
  entry: JournalEntry
  onClose: () => void
}

/** Side drawer for annotating one trade: setup, tags, emotion, rating, notes. */
export default function JournalEntryDrawer({ entry, onClose }: Props) {
  const annotate = useJournalStore((s) => s.annotate)
  const remove = useJournalStore((s) => s.remove)
  const [notes, setNotes] = useState(entry.notes ?? '')

  // Reset the notes buffer when the drawer switches to a different trade.
  useEffect(() => setNotes(entry.notes ?? ''), [entry.id, entry.notes])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const win = (entry.pnl ?? 0) >= 0

  function toggleTag(tag: string) {
    const next = entry.tags.includes(tag)
      ? entry.tags.filter((t) => t !== tag)
      : [...entry.tags, tag]
    void annotate(entry.id, { tags: next })
  }

  return (
    <>
      <div className="drawer-scrim" onClick={onClose} />
      <aside className="journal-drawer">
        <header className="drawer-head">
          <div>
            <span className={`badge-${entry.direction}`}>
              {entry.direction.toUpperCase()}
            </span>
            <span className="drawer-symbol">{entry.symbol}</span>
          </div>
          <button className="icon-btn" onClick={onClose} title="Close">
            <Icon name="close" size={14} />
          </button>
        </header>

        <div className={`drawer-pnl ${win ? 'profit' : 'loss'}`}>
          <div className="drawer-pnl-value mono">{formatCurrency(entry.pnl ?? 0)}</div>
          <div className="drawer-pnl-sub mono">
            {entry.r_multiple != null ? `${entry.r_multiple.toFixed(2)}R` : '—'}
          </div>
        </div>

        <dl className="drawer-facts">
          <Fact label="Entry" value={entry.entry_price.toFixed(5)} />
          <Fact label="Exit" value={entry.exit_price?.toFixed(5) ?? '—'} />
          <Fact label="Stop" value={entry.stop_loss?.toFixed(5) ?? '—'} />
          <Fact label="Target" value={entry.take_profit?.toFixed(5) ?? '—'} />
          <Fact label="Size" value={entry.quantity.toLocaleString()} />
          <Fact label="Held" value={entry.duration != null ? `${entry.duration} candles` : '—'} />
          <Fact
            label="Opened"
            value={`${formatDate(entry.entry_time)} ${formatTime(entry.entry_time)}`}
          />
        </dl>

        <section className="drawer-section">
          <h3>Setup</h3>
          <div className="chip-row">
            {SETUPS.map((s) => (
              <button
                key={s}
                className={`chip ${entry.setup === s ? 'chip-on' : ''}`}
                onClick={() => annotate(entry.id, { setup: entry.setup === s ? null : s })}
              >
                {s}
              </button>
            ))}
          </div>
        </section>

        <section className="drawer-section">
          <h3>What happened</h3>
          <div className="chip-row">
            {MISTAKE_TAGS.map((t) => (
              <button
                key={t}
                className={`chip ${entry.tags.includes(t) ? 'chip-on' : ''}`}
                onClick={() => toggleTag(t)}
              >
                {t}
              </button>
            ))}
          </div>
        </section>

        <section className="drawer-section">
          <h3>How you felt</h3>
          <div className="chip-row">
            {EMOTIONS.map((e) => (
              <button
                key={e}
                className={`chip ${entry.emotion === e ? 'chip-on' : ''}`}
                onClick={() => annotate(entry.id, { emotion: entry.emotion === e ? null : e })}
              >
                {e}
              </button>
            ))}
          </div>
        </section>

        <section className="drawer-section">
          <h3>Execution quality</h3>
          <div className="rating-row">
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                className={`star ${(entry.rating ?? 0) >= n ? 'star-on' : ''}`}
                onClick={() => annotate(entry.id, { rating: entry.rating === n ? null : n })}
                title={`${n} of 5`}
              >
                <Icon name="star" size={17} filled={(entry.rating ?? 0) >= n} />
              </button>
            ))}
          </div>
        </section>

        <section className="drawer-section">
          <h3>Notes</h3>
          <textarea
            className="drawer-notes"
            rows={5}
            value={notes}
            placeholder="What was the thinking? What would you do differently?"
            onChange={(e) => setNotes(e.target.value)}
            // Save on blur rather than per keystroke -- one write per edit.
            onBlur={() => {
              if (notes !== (entry.notes ?? '')) {
                void annotate(entry.id, { notes: notes || null })
              }
            }}
          />
        </section>

        <button
          className="drawer-delete"
          onClick={() => {
            void remove(entry.id)
            onClose()
          }}
        >
          Delete entry
        </button>
      </aside>
    </>
  )
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div className="drawer-fact">
      <dt>{label}</dt>
      <dd className="mono">{value}</dd>
    </div>
  )
}
