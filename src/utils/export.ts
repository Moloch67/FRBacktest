import type { Trade } from '../types'
import type { JournalEntry } from '../types/journal'

/** RFC-4180-ish escaping: quote fields containing commas, quotes, or newlines. */
function csvCell(v: string | number | null | undefined): string {
  if (v == null) return ''
  const s = String(v)
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}

function download(filename: string, content: string, mime = 'text/csv') {
  const blob = new Blob([content], { type: `${mime};charset=utf-8` })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}

function rowsToCsv(rows: (string | number | null | undefined)[][]): string {
  return rows.map((r) => r.map(csvCell).join(',')).join('\n')
}

export function exportJournalCsv(entries: JournalEntry[]) {
  const header = [
    'date', 'symbol', 'direction', 'quantity', 'entry_price', 'exit_price',
    'stop_loss', 'take_profit', 'duration_candles', 'pnl', 'r_multiple',
    'setup', 'tags', 'emotion', 'rating', 'notes',
  ]
  const rows = entries.map((e) => [
    new Date(e.entry_time).toISOString(),
    e.symbol,
    e.direction,
    e.quantity,
    e.entry_price,
    e.exit_price ?? '',
    e.stop_loss ?? '',
    e.take_profit ?? '',
    e.duration ?? '',
    e.pnl ?? '',
    e.r_multiple ?? '',
    e.setup ?? '',
    e.tags.join('; '),
    e.emotion ?? '',
    e.rating ?? '',
    e.notes ?? '',
  ])
  download(`frbacktest-journal-${new Date().toISOString().slice(0, 10)}.csv`, rowsToCsv([header, ...rows]))
}

export function exportTradesCsv(trades: Trade[]) {
  const header = [
    'symbol_note', 'direction', 'quantity', 'entry_price', 'entry_time',
    'exit_price', 'exit_time', 'stop_loss', 'take_profit', 'status', 'pnl', 'r_multiple', 'duration_candles',
  ]
  const rows = trades.map((t) => [
    '',
    t.type,
    t.quantity,
    t.entryPrice,
    new Date(t.entryTime).toISOString(),
    t.exitPrice ?? '',
    t.exitTime ? new Date(t.exitTime).toISOString() : '',
    t.stopLoss || '',
    t.takeProfit || '',
    t.status,
    t.pnl ?? '',
    t.rMultiple ?? '',
    t.duration ?? '',
  ])
  download(`frbacktest-trades-${new Date().toISOString().slice(0, 10)}.csv`, rowsToCsv([header, ...rows]))
}

export function exportJson(filename: string, data: unknown) {
  download(filename, JSON.stringify(data, null, 2), 'application/json')
}
