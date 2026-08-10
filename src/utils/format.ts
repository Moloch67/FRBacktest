export function formatCurrency(value: number, decimals = 2): string {
  // Math.abs() drops the sign, so it has to be put back for losses -- otherwise
  // -$220 renders as "$220" and reads as a gain.
  const sign = value >= 0 ? '+' : '−'
  return `${sign}$${Math.abs(value).toFixed(decimals)}`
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
