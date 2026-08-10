/**
 * A stylised screenshot of the app for the hero, drawn as SVG.
 *
 * A real screenshot would go stale every time the UI changes and would need to
 * be committed as a binary; this stays in sync with the CSS variables and costs
 * nothing to ship.
 */

function mulberry32(a: number): () => number {
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    const t = Math.imul(a ^ (a >>> 15), 1 | a)
    const t2 = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t2 ^ (t2 >>> 14)) >>> 0) / 4294967296
  }
}

const COUNT = 54
const W = 760
const H = 300

/** Candle the demo trade is entered on. */
const ENTRY_IDX = 18

function buildCandles() {
  const rng = mulberry32(7)
  const candles: { o: number; h: number; l: number; c: number }[] = []
  let price = 50
  let trend = 0

  for (let i = 0; i < COUNT; i++) {
    // Chop into the entry, then a clean rally out of it -- the hero should show
    // the trade working, not the account being handed back.
    const drift =
      i < ENTRY_IDX ? 0 : 0.5 * Math.max(0, 1 - (i - ENTRY_IDX) / 30)
    trend += (rng() - 0.5) * 0.32
    trend = Math.max(-0.35, Math.min(0.35, trend))

    const open = price
    const close = open + drift + trend + (rng() - 0.5) * 1.5
    const high = Math.max(open, close) + rng() * 1.1
    const low = Math.min(open, close) - rng() * 1.1
    candles.push({ o: open, h: high, l: low, c: close })
    price = close
  }
  return candles
}

export default function ChartMock() {
  const candles = buildCandles()
  const highs = candles.map((c) => c.h)
  const lows = candles.map((c) => c.l)
  const max = Math.max(...highs)
  const min = Math.min(...lows)
  const range = max - min || 1

  const slot = W / COUNT
  const bodyW = slot * 0.55
  const y = (v: number) => H - ((v - min) / range) * (H - 30) - 15

  // Anchor the demo trade to a real candle so the levels look plausible.
  const entryIdx = ENTRY_IDX
  const entry = candles[entryIdx].c
  const stop = entry - range * 0.1
  const target = entry + range * 0.46

  return (
    <div className="mock">
      <div className="mock-chrome">
        <div className="mock-dots">
          <span /><span /><span />
        </div>
        <div className="mock-tabs">
          <span className="mock-tab on">EURUSD · 1H</span>
          <span className="mock-tab">Journal</span>
          <span className="mock-tab">Analytics</span>
        </div>
        <span className="mock-badge">Replay</span>
      </div>

      <div className="mock-body">
        <svg viewBox={`0 0 ${W} ${H}`} className="mock-chart" preserveAspectRatio="none">
          {[0.2, 0.4, 0.6, 0.8].map((f) => (
            <line
              key={f}
              x1={0}
              x2={W}
              y1={H * f}
              y2={H * f}
              stroke="var(--border-color)"
              strokeWidth={1}
            />
          ))}

          <rect
            x={entryIdx * slot}
            y={y(target)}
            width={W - entryIdx * slot}
            height={y(entry) - y(target)}
            fill="var(--accent-green)"
            opacity={0.09}
          />
          <rect
            x={entryIdx * slot}
            y={y(entry)}
            width={W - entryIdx * slot}
            height={y(stop) - y(entry)}
            fill="var(--accent-red)"
            opacity={0.09}
          />

          {[
            { v: target, c: 'var(--accent-green)' },
            { v: entry, c: 'var(--accent-blue)' },
            { v: stop, c: 'var(--accent-red)' },
          ].map(({ v, c }) => (
            <line
              key={v}
              x1={entryIdx * slot}
              x2={W}
              y1={y(v)}
              y2={y(v)}
              stroke={c}
              strokeWidth={1}
              strokeDasharray="4 4"
              opacity={0.85}
            />
          ))}

          {candles.map((c, i) => {
            const up = c.c >= c.o
            const colour = up ? 'var(--accent-green)' : 'var(--accent-red)'
            const x = i * slot + slot / 2
            return (
              <g key={i}>
                <line x1={x} x2={x} y1={y(c.h)} y2={y(c.l)} stroke={colour} strokeWidth={1} />
                <rect
                  x={x - bodyW / 2}
                  y={y(Math.max(c.o, c.c))}
                  width={bodyW}
                  height={Math.max(1, Math.abs(y(c.o) - y(c.c)))}
                  fill={colour}
                />
              </g>
            )
          })}
        </svg>

        <aside className="mock-panel">
          <div className="mock-panel-row">
            <span>Equity</span>
            <strong className="mono">$104,820</strong>
          </div>
          <div className="mock-rule">
            <div className="mock-rule-head">
              <span>Profit target</span>
              <span className="mono">48%</span>
            </div>
            <div className="mock-track"><i style={{ width: '48%' }} className="ok" /></div>
          </div>
          <div className="mock-rule">
            <div className="mock-rule-head">
              <span>Daily loss</span>
              <span className="mono">12%</span>
            </div>
            <div className="mock-track"><i style={{ width: '12%' }} className="ok" /></div>
          </div>
          <div className="mock-rule">
            <div className="mock-rule-head">
              <span>Max drawdown</span>
              <span className="mono">31%</span>
            </div>
            <div className="mock-track"><i style={{ width: '31%' }} className="warn" /></div>
          </div>

          <div className="mock-trades">
            {[
              { d: 'L', s: 'Breakout', p: '+$1,240' },
              { d: 'S', s: 'Reversal', p: '−$380' },
              { d: 'L', s: 'Pullback', p: '+$960' },
            ].map((t) => (
              <div key={t.s} className="mock-trade">
                <span className={`mock-side ${t.d === 'L' ? 'long' : 'short'}`}>{t.d}</span>
                <span className="mock-setup">{t.s}</span>
                <span className={`mono ${t.p.startsWith('+') ? 'profit' : 'loss'}`}>{t.p}</span>
              </div>
            ))}
          </div>
        </aside>
      </div>
    </div>
  )
}
