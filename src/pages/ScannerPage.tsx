import { useEffect, useMemo, useState } from 'react'
import { INSTRUMENTS } from '../data/instruments'
import { loadCandles } from '../data/loadCandles'
import { evaluateSignal } from '../utils/scanner'
import { useGamificationStore } from '../store/gamificationStore'
import { useNotificationStore } from '../store/notificationStore'
import { formatDate } from '../utils/format'
import Icon from '../components/ui/Icon'
import type { OHLCV } from '../types'

const SCAN_KEY = 'frb:scanner:last'

/**
 * Multi-market signal scanner: the same small set of indicators computed for
 * every instrument at the same replay date, laid out as a heatmap so setups
 * jump out at a glance. Ethics filter drops assets a sharia-compliant or
 * ESG-constrained account wouldn't touch (crypto).
 */
export default function ScannerPage() {
  const [markets, setMarkets] = useState<{ symbol: string; name: string; data: OHLCV[] }[]>([])
  const [index, setIndex] = useState(0)
  const [sharia, setSharia] = useState(false)
  const track = useGamificationStore((s) => s.track)

  useEffect(() => {
    let alive = true
    void Promise.all(
      INSTRUMENTS.map(async (i) => ({
        symbol: i.symbol,
        name: i.name,
        data: (await loadCandles(i.symbol)).data,
      }))
    ).then((all) => {
      if (!alive) return
      const minLen = Math.min(...all.map((m) => m.data.length))
      setMarkets(all)
      setIndex(minLen - 1)
      track('scannerRun')
    })
    return () => {
      alive = false
    }
  }, [track])

  const maxIndex = markets.length > 0 ? Math.min(...markets.map((m) => m.data.length)) - 1 : 0

  const visible = useMemo(() => {
    const list = sharia ? markets.filter((m) => m.symbol !== 'BTCUSD') : markets
    return list
      .map((m) => {
        const signal = evaluateSignal(m.data, Math.min(index, m.data.length - 1))
        return {
          symbol: m.symbol,
          name: m.name,
          lastClose: signal.lastClose,
          time: m.data[Math.min(index, m.data.length - 1)]?.time ?? 0,
          signal,
        }
      })
      .filter((s) => s.time > 0)
  }, [markets, index, sharia])

  const longs = visible.filter((v) => v.signal.bias === 'long').length
  const shorts = visible.filter((v) => v.signal.bias === 'short').length

  function rescan() {
    const prev = JSON.parse(localStorage.getItem(SCAN_KEY) ?? '{}') as Record<string, string>
    const next: Record<string, string> = {}
    const notify = useNotificationStore.getState().notify

    for (const v of visible) {
      next[v.symbol] = v.signal.bias
      if (v.signal.bias !== 'neutral' && prev[v.symbol] !== v.signal.bias) {
        notify({
          icon: 'radar',
          title: `New signal: ${v.symbol} ${v.signal.bias}`,
          body: `Bias flipped to ${v.signal.bias} at ${formatDate(v.time)} — check the chart.`,
          link: '/replay',
        })
      }
    }
    localStorage.setItem(SCAN_KEY, JSON.stringify(next))
    track('scannerRun')
  }

  return (
    <div className="journal-page">
      <header className="journal-head">
        <div>
          <h1>Signal scanner</h1>
          <p>
            {markets.length === 0
              ? 'Loading markets…'
              : `${visible.length} markets · ${longs} long · ${shorts} short · ${visible.length - longs - shorts} flat`}
          </p>
        </div>
        <button className="btn-secondary" onClick={rescan} disabled={visible.length === 0}>
          <Icon name="radar" size={13} />
          Re-scan
        </button>
      </header>

      {markets.length === 0 ? (
        <div className="admin-empty">Loading candle data…</div>
      ) : (
        <>
          <section className="panel">
            <div className="panel-head">
              <span className="panel-head-title">
                <Icon name="target" size={13} />
                As of
              </span>
              <span className="panel-head-meta mono">
                {formatDate(visible[0]?.time ?? 0)}
              </span>
            </div>

            <input
              type="range"
              min={100}
              max={maxIndex}
              value={index}
              onChange={(e) => setIndex(parseInt(e.target.value))}
              className="progress-slider"
            />
            <div className="progress-labels">
              <span>Candle {index - 99} of {maxIndex - 99}</span>
              <label className="scanner-toggle">
                <input
                  type="checkbox"
                  checked={sharia}
                  onChange={(e) => setSharia(e.target.checked)}
                />
                Sharia / ESG filter
              </label>
            </div>

            <p className="mc-note">
              Same indicators, every market, same point in time. Trend = EMA
              position, Momentum = RSI, Breakout = 20-bar range, Volatility =
              ATR vs its own history. Signals change when the slider moves —
              use Re-scan to get alerted to new ones.
            </p>
          </section>

          <div className="admin-table-wrap">
            <table className="admin-table scanner-table">
              <thead>
                <tr>
                  <th>Market</th>
                  <th>Trend</th>
                  <th>Momentum</th>
                  <th>Breakout</th>
                  <th>Volatility</th>
                  <th>Bias</th>
                  <th className="num">Close</th>
                </tr>
              </thead>
              <tbody>
                {visible.map((v) => (
                  <tr key={v.symbol}>
                    <td>
                      <div className="admin-user-name">{v.symbol}</div>
                      <div className="admin-user-email">{v.name}</div>
                    </td>
                    <Cell kind={cellKind(v.signal.trend, 'long', 'short')} label={labelOf(v.signal.trend)} />
                    <Cell kind={momentumKind(v.signal.momentum)} label={labelOf(v.signal.momentum)} />
                    <Cell kind={cellKind(v.signal.breakout, 'above', 'below')} label={labelOf(v.signal.breakout)} />
                    <Cell kind={v.signal.volatility === 'expanding' ? 'warn' : 'neutral'} label={labelOf(v.signal.volatility)} />
                    <Cell kind={cellKind(v.signal.bias, 'long', 'short')} label={labelOf(v.signal.bias)} strong />
                    <td className={`mono num ${v.signal.bias === 'long' ? 'profit' : v.signal.bias === 'short' ? 'loss' : 'muted'}`}>
                      {v.lastClose.toFixed(5)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  )
}

type CellKind = 'long' | 'short' | 'warn' | 'neutral'

function cellKind(
  value: string,
  positive: string,
  negative: string
): CellKind {
  return value === positive ? 'long' : value === negative ? 'short' : 'neutral'
}

function momentumKind(m: string): CellKind {
  return m === 'overbought' || m === 'oversold' ? 'warn' : 'neutral'
}

function labelOf(v: string): string {
  switch (v) {
    case 'long': return 'Long'
    case 'short': return 'Short'
    case 'above': return 'Above range'
    case 'below': return 'Below range'
    case 'overbought': return 'Overbought'
    case 'oversold': return 'Oversold'
    case 'expanding': return 'Expanding'
    case 'contracting': return 'Contracting'
    case 'neutral': return '—'
    default: return v
  }
}

function Cell({ kind, label, strong }: { kind: CellKind; label: string; strong?: boolean }) {
  return (
    <td>
      <span className={`scan-cell ${kind} ${strong ? 'strong' : ''}`}>{label}</span>
    </td>
  )
}
