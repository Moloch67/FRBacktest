/**
 * Compact magnitude suffixes so a large P&L reads as "+$1.20M" instead of a
 * 12-digit number, and an absurd/corrupt value stays short (e.g. "+$2.56e+62")
 * rather than spilling 20 digits of exponential across the card.
 */
const MAGNITUDES: { v: number; s: string }[] = [
  { v: 1e12, s: 'T' },
  { v: 1e9, s: 'B' },
  { v: 1e6, s: 'M' },
]

export function formatCurrency(value: number, decimals = 2): string {
  // Math.abs() drops the sign, so it has to be put back for losses -- otherwise
  // -$220 renders as "$220" and reads as a gain.
  const sign = value >= 0 ? '+' : '−'
  const abs = Math.abs(value)
  if (!Number.isFinite(abs)) return `${sign}$∞`
  // Beyond a quadrillion any real trade P&L is nonsense; keep it short.
  if (abs >= 1e15) return `${sign}$${abs.toExponential(2)}`
  for (const { v, s } of MAGNITUDES) {
    if (abs >= v) return `${sign}$${(abs / v).toFixed(2)}${s}`
  }
  return `${sign}$${abs.toFixed(decimals)}`
}

/** Plain number with the same large-value guard (for ratios like profit factor). */
export function formatNumber(value: number, decimals = 2): string {
  if (!Number.isFinite(value)) return '∞'
  const abs = Math.abs(value)
  if (abs >= 1e15) return value.toExponential(2)
  for (const { v, s } of MAGNITUDES) {
    if (abs >= v) return `${(value / v).toFixed(2)}${s}`
  }
  return value.toFixed(decimals)
}

export function formatPercent(value: number, decimals = 2): string {
  const sign = value >= 0 ? '+' : '−'
  return `${sign}${(Math.abs(value) * 100).toFixed(decimals)}%`
}

export function formatDate(ts: number): string {
  return new Date(ts).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

export function formatTime(ts: number): string {
  return new Date(ts).toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
  })
}

export function formatDuration(candles: number): string {
  if (candles < 60) return `${candles}m`
  const h = Math.floor(candles / 60)
  const m = candles % 60
  return m > 0 ? `${h}h ${m}m` : `${h}h`
}
