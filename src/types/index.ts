export interface OHLCV {
  time: number
  open: number
  high: number
  low: number
  close: number
  volume: number
}

export interface Trade {
  id: string
  type: 'long' | 'short'
  entryPrice: number
  entryTime: number
  stopLoss: number
  takeProfit: number
  quantity: number
  status: 'open' | 'closed'
  exitPrice?: number
  exitTime?: number
  pnl?: number
  rMultiple?: number
  duration?: number
}

export interface Market {
  symbol: string
  name: string
  data: OHLCV[]
}

export interface TradeStats {
  totalTrades: number
  winningTrades: number
  losingTrades: number
  winRate: number
  longTrades: number
  shortTrades: number
  avgRR: number
  avgWin: number
  avgLoss: number
  totalProfit: number
  netPnL: number
  profitFactor: number
  expectancy: number
  maxDrawdown: number
  largestWin: number
  largestLoss: number
  avgTradeDuration: number
  consecutiveWins: number
  consecutiveLosses: number
}

export interface EquityPoint {
  time: number
  equity: number
}
