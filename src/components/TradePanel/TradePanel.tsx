import { useState, useEffect, useRef } from 'react'
import { useTradeStore } from '../../store/tradeStore'
import { useReplayStore } from '../../store/replayStore'
import { useMarketStore } from '../../store/marketStore'
import { formatCurrency } from '../../utils/format'
import { instrumentOf } from '../../data/instruments'
import Icon from '../ui/Icon'

type OrderType = 'market' | 'limit'

export default function TradePanel() {
  const [tradeType, setTradeType] = useState<'long' | 'short'>('long')
  const [quantity, setQuantity] = useState(1000)
  const [stopLoss, setStopLoss] = useState('')
  const [takeProfit, setTakeProfit] = useState('')
  const [slPips, setSlPips] = useState('')
  const [tpPips, setTpPips] = useState('')
  const [orderType, setOrderType] = useState<OrderType>('market')
  const [flash, setFlash] = useState<'win' | 'loss' | null>(null)
  const flashTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  const { addTrade, openTrades, closeTrade, updateSLTP } = useTradeStore()
  const currentIndex = useReplayStore((s) => s.currentIndex)
  const market = useMarketStore((s) => s.market)
  const currentCandle = market.data[currentIndex]

  const entryPrice = currentCandle?.close ?? 0
  const inst = instrumentOf(market.symbol)
  const pipSize = inst.pip
  const dp = inst.decimals

  useEffect(() => {
    const sl = parseFloat(slPips)
    const tp = parseFloat(tpPips)
    if (!isNaN(sl) && sl > 0) {
      if (tradeType === 'long') setStopLoss((entryPrice - sl * pipSize).toFixed(dp))
      else setStopLoss((entryPrice + sl * pipSize).toFixed(dp))
    }
    if (!isNaN(tp) && tp > 0) {
      if (tradeType === 'long') setTakeProfit((entryPrice + tp * pipSize).toFixed(dp))
      else setTakeProfit((entryPrice - tp * pipSize).toFixed(dp))
    }
  }, [slPips, tpPips, tradeType, entryPrice, pipSize, dp])

  const slNum = parseFloat(stopLoss)
  const tpNum = parseFloat(takeProfit)
  const riskAmount = slNum && !isNaN(slNum)
    ? Math.abs(entryPrice - slNum) * quantity
    : 0
  const rewardAmount = tpNum && !isNaN(tpNum)
    ? Math.abs(tpNum - entryPrice) * quantity
    : 0
  const rr = riskAmount > 0 ? (rewardAmount / riskAmount) : 0

  const handlePlaceTrade = () => {
    const sl = parseFloat(stopLoss)
    const tp = parseFloat(takeProfit)
    addTrade({
      type: tradeType,
      entryPrice,
      entryTime: currentCandle.time,
      stopLoss: isNaN(sl) ? 0 : sl,
      takeProfit: isNaN(tp) ? 0 : tp,
      quantity,
      status: 'open',
    })
    setStopLoss('')
    setTakeProfit('')
    setSlPips('')
    setTpPips('')
  }

  const currentPrice = currentCandle?.close ?? 0
  const openTrade = openTrades[0]

  const handleCloseTrade = () => {
    if (!openTrade) return
    const win = openTrade.type === 'long'
      ? currentPrice > openTrade.entryPrice
      : openTrade.entryPrice > currentPrice
    setFlash(win ? 'win' : 'loss')
    if (flashTimer.current) clearTimeout(flashTimer.current)
    flashTimer.current = setTimeout(() => setFlash(null), 950)
    closeTrade(
      openTrade.id,
      currentPrice,
      currentCandle.time,
      currentIndex - market.data.findIndex((d) => d.time === openTrade.entryTime)
    )
  }

  useEffect(() => () => {
    if (flashTimer.current) clearTimeout(flashTimer.current)
  }, [])

  return (
    <div className={`trade-panel ${flash ? `flash-${flash}` : ''}`}>
      <div className="tp-header">
        <div className="tp-title">Trade Panel</div>
        {!openTrade && (
          <div className="tp-order-types">
            <button
              className={`tp-ot ${orderType === 'market' ? 'tp-ot-on' : ''}`}
              onClick={() => setOrderType('market')}
            >
              Market
            </button>
            <button
              className={`tp-ot ${orderType === 'limit' ? 'tp-ot-on' : ''}`}
              onClick={() => setOrderType('limit')}
            >
              Limit
            </button>
          </div>
        )}
      </div>

      {openTrade ? (
        <div className="open-trade-detail">
          <div className={`trade-type-badge ${openTrade.type}`}>
            {openTrade.type.toUpperCase()}
          </div>
          <div className="trade-detail-row">
            <span>Entry</span>
            <span className="mono">{openTrade.entryPrice.toFixed(dp)}</span>
          </div>
          <div className="trade-detail-row">
            <span>SL <span className="tp-drag-hint">(drag on chart)</span></span>
            <span className="mono">
              {openTrade.stopLoss > 0 ? openTrade.stopLoss.toFixed(dp) : '—'}
            </span>
          </div>
          <div className="trade-detail-row">
            <span>TP <span className="tp-drag-hint">(drag on chart)</span></span>
            <span className="mono">
              {openTrade.takeProfit > 0 ? openTrade.takeProfit.toFixed(dp) : '—'}
            </span>
          </div>
          <div className="trade-detail-row">
            <span>Qty</span>
            <span className="mono">{openTrade.quantity.toLocaleString()}</span>
          </div>
          <div className="trade-detail-row pnl-row">
            <span>Floating PnL</span>
            <span className={`mono ${openTrade.type === 'long'
              ? currentPrice >= openTrade.entryPrice ? 'profit' : 'loss'
              : currentPrice <= openTrade.entryPrice ? 'profit' : 'loss'
            }`}>
              {formatCurrency(openTrade.type === 'long'
                ? (currentPrice - openTrade.entryPrice) * openTrade.quantity
                : (openTrade.entryPrice - currentPrice) * openTrade.quantity
              )}
            </span>
          </div>

          <div className="sl-tp-edit">
            <div className="edit-row">
              <label>SL</label>
              <input
                type="number"
                value={openTrade.stopLoss || ''}
                onChange={(e) => {
                  const val = parseFloat(e.target.value)
                  updateSLTP(openTrade.id, isNaN(val) ? 0 : val, openTrade.takeProfit)
                }}
                className="trade-input"
                step={pipSize}
              />
            </div>
            <div className="edit-row">
              <label>TP</label>
              <input
                type="number"
                value={openTrade.takeProfit || ''}
                onChange={(e) => {
                  const val = parseFloat(e.target.value)
                  updateSLTP(openTrade.id, openTrade.stopLoss, isNaN(val) ? 0 : val)
                }}
                className="trade-input"
                step={pipSize}
              />
            </div>
          </div>

          <button
            className="btn-close-trade"
            onClick={handleCloseTrade}
          >
            Close Trade
          </button>
        </div>
      ) : (
        <>
          <div className="tp-entry-price">
            <span className="tp-entry-label">Entry Price</span>
            <span className="tp-entry-value mono">{entryPrice.toFixed(dp)}</span>
          </div>

          <div className="trade-type-select">
            <button
              className={`type-btn ${tradeType === 'long' ? 'active-long' : ''}`}
              onClick={() => setTradeType('long')}
            >
              <Icon name="arrowUp" size={13} /> Long
            </button>
            <button
              className={`type-btn ${tradeType === 'short' ? 'active-short' : ''}`}
              onClick={() => setTradeType('short')}
            >
              <Icon name="arrowDown" size={13} /> Short
            </button>
          </div>

          <div className="trade-form">
            <div className="form-row">
              <label>Quantity ($)</label>
              <input
                type="number"
                value={quantity}
                onChange={(e) => setQuantity(Math.max(1, parseInt(e.target.value) || 0))}
                className="trade-input"
              />
            </div>

            <div className="form-row">
              <label>SL (pips)</label>
              <input
                type="number"
                value={slPips}
                onChange={(e) => setSlPips(e.target.value)}
                className="trade-input"
                placeholder="e.g. 20"
              />
            </div>

            <div className="form-row">
              <label>TP (pips)</label>
              <input
                type="number"
                value={tpPips}
                onChange={(e) => setTpPips(e.target.value)}
                className="trade-input"
                placeholder="e.g. 40"
              />
            </div>

            {riskAmount > 0 && (
              <div className="rr-display">
                <div className="rr-bar">
                  <div className="rr-bar-risk" style={{ flex: 1 }} />
                  <div className="rr-bar-reward" style={{ flex: Math.min(rr, 5) }} />
                </div>
                <div className="rr-info">
                  <span>Risk: {formatCurrency(riskAmount)}</span>
                  <span>Reward: {formatCurrency(rewardAmount)}</span>
                </div>
                <div className="rr-value">R:R = {rr.toFixed(2)}</div>
              </div>
            )}

            <button className="btn-place-trade" onClick={handlePlaceTrade}>
              Place {orderType === 'market' ? '' : 'Limit '}{tradeType === 'long' ? 'Long' : 'Short'}
            </button>
          </div>
        </>
      )}

      <TradeHistory />
    </div>
  )
}

function TradeHistory() {
  const { closedTrades } = useTradeStore()

  return (
    <div className="trade-history">
      <div className="panel-title">History</div>
      {closedTrades.length === 0 ? (
        <div className="empty-state">No closed trades</div>
      ) : (
        <div className="history-list">
          {[...closedTrades].reverse().slice(0, 20).map((t) => (
            <div key={t.id} className={`history-item ${(t.pnl ?? 0) >= 0 ? 'win' : 'loss'}`}>
              <div className="history-header">
                <span className={`badge-${t.type}`}>{t.type.toUpperCase()}</span>
                <span className={`pnl-label ${(t.pnl ?? 0) >= 0 ? 'profit' : 'loss'}`}>
                  {formatCurrency(t.pnl ?? 0)}
                </span>
              </div>
              <div className="history-detail">
                <span>R: {t.rMultiple?.toFixed(2) ?? '—'}</span>
                <span>{t.duration ? `${t.duration}c` : '—'}</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
