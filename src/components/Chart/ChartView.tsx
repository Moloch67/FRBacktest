import { useEffect, useRef, useState, useCallback } from 'react'
import {
  createChart,
  createSeriesMarkers,
  ColorType,
  CrosshairMode,
  LineStyle,
  CandlestickSeries,
  type IChartApi,
  type IPriceLine,
  type ISeriesApi,
  type ISeriesMarkersPluginApi,
  type SeriesMarker,
  type Time,
} from 'lightweight-charts'
import { useMarketStore } from '../../store/marketStore'
import { useReplayStore } from '../../store/replayStore'
import { useTradeStore } from '../../store/tradeStore'
import { instrumentOf } from '../../data/instruments'

const C = {
  bg: '#000000',
  text: '#666666',
  grid: '#141414',
  up: '#0cce6b',
  down: '#f05252',
  entry: '#3291ff',
  sl: '#f05252',
  tp: '#0cce6b',
  slDrag: '#f98b8b',
  tpDrag: '#4ade80',
  crosshair: '#333333',
  crosshairLabel: '#1a1a1a',
  markerNeutral: '#808080',
}

type DragTarget = 'sl' | 'tp' | null

export default function ChartView() {
  const containerRef = useRef<HTMLDivElement>(null)
  const chartRef = useRef<IChartApi | null>(null)
  const seriesRef = useRef<ISeriesApi<'Candlestick'> | null>(null)
  const markersRef = useRef<ISeriesMarkersPluginApi<Time> | null>(null)
  const priceLinesRef = useRef<IPriceLine[]>([])
  const userMovedRef = useRef(false)
  const handleRefs = useRef<{
    entry: HTMLDivElement | null
    sl: HTMLDivElement | null
    tp: HTMLDivElement | null
  }>({ entry: null, sl: null, tp: null })

  const dragRef = useRef<{
    target: DragTarget
    currentPrice: number
  }>({ target: null, currentPrice: 0 })

  const [dragPreview, setDragPreview] = useState<{
    target: 'sl' | 'tp'
    price: number
  } | null>(null)

  const market = useMarketStore((s) => s.market)
  const currentIndex = useReplayStore((s) => s.currentIndex)
  const openTrades = useTradeStore((s) => s.openTrades)
  const closedTrades = useTradeStore((s) => s.closedTrades)

  const openTrade = openTrades[0]
  const dp = instrumentOf(market.symbol).decimals

  /** Re-position the overlay handles to match the price lines on screen. */
  const updateHandles = useCallback(() => {
    const series = seriesRef.current
    if (!series) return
    const trade = useTradeStore.getState().openTrades[0]

    const place = (
      el: HTMLDivElement | null,
      price: number | null | undefined
    ) => {
      if (!el) return
      if (price == null || price <= 0) {
        el.style.display = 'none'
        return
      }
      const y = series.priceToCoordinate(price)
      if (y === null) {
        el.style.display = 'none'
        return
      }
      el.style.display = 'flex'
      el.style.top = `${y}px`
    }

    place(handleRefs.current.entry, trade?.entryPrice)
    const preview = dragRef.current.target
    place(handleRefs.current.sl, preview === 'sl' ? dragRef.current.currentPrice : trade?.stopLoss)
    place(handleRefs.current.tp, preview === 'tp' ? dragRef.current.currentPrice : trade?.takeProfit)
  }, [])

  const initChart = useCallback(() => {
    if (!containerRef.current) return

    const chart = createChart(containerRef.current, {
      layout: {
        background: { type: ColorType.Solid, color: C.bg },
        textColor: C.text,
        attributionLogo: false,
      },
      grid: {
        vertLines: { color: C.grid },
        horzLines: { color: C.grid },
      },
      crosshair: {
        mode: CrosshairMode.Normal,
        vertLine: { color: C.crosshair, labelBackgroundColor: C.crosshairLabel },
        horzLine: { color: C.crosshair, labelBackgroundColor: C.crosshairLabel },
      },
      timeScale: {
        borderColor: C.grid,
        timeVisible: true,
        secondsVisible: false,
        rightOffset: 6,
      },
      rightPriceScale: {
        borderColor: C.grid,
        scaleMargins: { top: 0.12, bottom: 0.12 },
      },
      width: containerRef.current.clientWidth,
      height: containerRef.current.clientHeight,
    })

    const candleSeries = chart.addSeries(CandlestickSeries, {
      upColor: C.up,
      downColor: C.down,
      borderUpColor: C.up,
      borderDownColor: C.down,
      wickUpColor: C.up,
      wickDownColor: C.down,
      priceLineVisible: true,
      priceLineColor: C.crosshair,
      priceLineStyle: LineStyle.Dotted,
    })

    chartRef.current = chart
    seriesRef.current = candleSeries
    markersRef.current = createSeriesMarkers(candleSeries, [])

    chart.timeScale().subscribeVisibleLogicalRangeChange(() => {
      userMovedRef.current = true
      updateHandles()
    })

    chart.subscribeClick((param) => {
      if (param.time == null) return
      const seconds = param.time as unknown as number
      if (typeof seconds !== 'number') return

      const timeMs = seconds * 1000
      const data = useMarketStore.getState().market.data
      const idx = data.findIndex((d) => d.time === timeMs)
      if (idx >= 0) useReplayStore.getState().jumpTo(idx)
    })

    const handleResize = () => {
      if (containerRef.current && chartRef.current) {
        chartRef.current.applyOptions({
          width: containerRef.current.clientWidth,
          height: containerRef.current.clientHeight,
        })
        updateHandles()
      }
    }
    window.addEventListener('resize', handleResize)

    return () => {
      window.removeEventListener('resize', handleResize)
      chart.remove()
      chartRef.current = null
      seriesRef.current = null
      markersRef.current = null
      priceLinesRef.current = []
    }
  }, [updateHandles])

  useEffect(() => {
    const cleanup = initChart()
    return () => cleanup?.()
  }, [initChart])

  useEffect(() => {
    userMovedRef.current = false
  }, [market.symbol])

  useEffect(() => {
    if (!seriesRef.current) return
    const data = market.data.slice(0, currentIndex + 1).map((d) => ({
      time: (d.time / 1000) as Time,
      open: d.open,
      high: d.high,
      low: d.low,
      close: d.close,
    }))
    seriesRef.current.setData(data)
    if (!userMovedRef.current) chartRef.current?.timeScale().fitContent()
    updateHandles()
  }, [market.data, currentIndex, updateHandles])

  useEffect(() => {
    const series = seriesRef.current
    if (!series) return

    for (const line of priceLinesRef.current) series.removePriceLine(line)
    priceLinesRef.current = []

    const trade = openTrades[0]
    if (!trade) return

    const add = (price: number, color: string, title: string) => {
      priceLinesRef.current.push(
        series.createPriceLine({
          price,
          color,
          lineWidth: 1,
          lineStyle: LineStyle.Dashed,
          axisLabelVisible: true,
          title,
        })
      )
    }

    add(trade.entryPrice, C.entry, 'Entry')
    if (trade.stopLoss) add(trade.stopLoss, C.sl, 'SL')
    if (trade.takeProfit) add(trade.takeProfit, C.tp, 'TP')
    updateHandles()
  }, [openTrades, updateHandles])

  useEffect(() => {
    if (!markersRef.current) return

    const markers: SeriesMarker<Time>[] = []

    for (const t of closedTrades) {
      markers.push({
        time: (t.entryTime / 1000) as Time,
        position: t.type === 'long' ? 'belowBar' : 'aboveBar',
        color: C.markerNeutral,
        shape: t.type === 'long' ? 'arrowUp' : 'arrowDown',
        text: t.type === 'long' ? 'B' : 'S',
      })
      if (t.exitTime) {
        const won = (t.pnl ?? 0) >= 0
        markers.push({
          time: (t.exitTime / 1000) as Time,
          position: t.type === 'long' ? 'aboveBar' : 'belowBar',
          color: won ? C.up : C.down,
          shape: 'circle',
          text: `${(t.rMultiple ?? 0).toFixed(1)}R`,
        })
      }
    }

    for (const t of openTrades) {
      markers.push({
        time: (t.entryTime / 1000) as Time,
        position: t.type === 'long' ? 'belowBar' : 'aboveBar',
        color: C.entry,
        shape: t.type === 'long' ? 'arrowUp' : 'arrowDown',
        text: t.type === 'long' ? 'BUY' : 'SELL',
      })
    }

    markers.sort((a, b) => (a.time as number) - (b.time as number))
    markersRef.current.setMarkers(markers)
  }, [closedTrades, openTrades])

  /** Commit a finished drag to the trade store. */
  const commitDrag = useCallback(() => {
    const { target, currentPrice } = dragRef.current
    dragRef.current = { target: null, currentPrice: 0 }
    setDragPreview(null)

    if (!target) return
    const trade = useTradeStore.getState().openTrades[0]
    if (!trade) return

    const lineIndex = target === 'sl' ? 1 : 2
    const line = priceLinesRef.current[lineIndex]
    if (line) {
      line.applyOptions({
        price: currentPrice,
        color: target === 'sl' ? C.sl : C.tp,
        lineWidth: 1,
      })
    }

    if (target === 'sl') {
      useTradeStore.getState().updateSLTP(trade.id, currentPrice, trade.takeProfit)
    } else {
      useTradeStore.getState().updateSLTP(trade.id, trade.stopLoss, currentPrice)
    }
    updateHandles()
  }, [updateHandles])

  /** Move the dragged price line + label to a pixel position. */
  const moveDrag = useCallback(
    (clientY: number) => {
      const series = seriesRef.current
      const container = containerRef.current
      if (!series || !container) return

      const rect = container.getBoundingClientRect()
      const y = clientY - rect.top
      const price = series.coordinateToPrice(y)
      if (price === null || price === undefined) return

      const target = dragRef.current.target
      if (!target) return
      dragRef.current.currentPrice = price

      const lineIndex = target === 'sl' ? 1 : 2
      const line = priceLinesRef.current[lineIndex]
      if (line) {
        line.applyOptions({
          price,
          color: target === 'sl' ? C.slDrag : C.tpDrag,
          lineWidth: 2,
        })
      }
      setDragPreview({ target, price })
      updateHandles()
    },
    [updateHandles]
  )

  /** Start dragging from a handle label (TradingView-style). */
  const startHandleDrag = useCallback(
    (target: 'sl' | 'tp', e: React.MouseEvent) => {
      e.preventDefault()
      e.stopPropagation()
      const trade = useTradeStore.getState().openTrades[0]
      if (!trade) return
      const start = target === 'sl' ? trade.stopLoss : trade.takeProfit
      if (!start) return

      dragRef.current = { target, currentPrice: start }

      const onMove = (ev: MouseEvent) => moveDrag(ev.clientY)
      const onUp = () => {
        window.removeEventListener('mousemove', onMove)
        window.removeEventListener('mouseup', onUp)
        commitDrag()
      }
      window.addEventListener('mousemove', onMove)
      window.addEventListener('mouseup', onUp)
    },
    [moveDrag, commitDrag]
  )

  useEffect(() => {
    const container = containerRef.current
    const series = seriesRef.current
    if (!container || !series) return

    const getMousePos = (e: MouseEvent) => {
      const rect = container.getBoundingClientRect()
      return {
        x: e.clientX - rect.left,
        y: e.clientY - rect.top,
      }
    }

    const findNearbyLine = (y: number): DragTarget => {
      const trade = useTradeStore.getState().openTrades[0]
      if (!trade) return null

      const price = series.coordinateToPrice(y)
      if (price === null || price === undefined) return null

      const threshold = Math.abs(trade.entryPrice * 0.003)

      if (trade.stopLoss && Math.abs(price - trade.stopLoss) < threshold) {
        return 'sl'
      }
      if (trade.takeProfit && Math.abs(price - trade.takeProfit) < threshold) {
        return 'tp'
      }
      return null
    }

    const handleMouseDown = (e: MouseEvent) => {
      if ((e.target as HTMLElement).closest('.chart-handle')) return
      const pos = getMousePos(e)
      const target = findNearbyLine(pos.y)

      if (target) {
        e.preventDefault()
        const trade = useTradeStore.getState().openTrades[0]
        if (!trade) return
        dragRef.current = {
          target,
          currentPrice: target === 'sl' ? trade.stopLoss : trade.takeProfit,
        }

        const onMove = (ev: MouseEvent) => moveDrag(ev.clientY)
        const onUp = () => {
          window.removeEventListener('mousemove', onMove)
          window.removeEventListener('mouseup', onUp)
          commitDrag()
        }
        window.addEventListener('mousemove', onMove)
        window.addEventListener('mouseup', onUp)
      }
    }

    const handleMouseMove = (e: MouseEvent) => {
      if (dragRef.current.target) return
      const pos = getMousePos(e)
      const target = findNearbyLine(pos.y)
      container.style.cursor = target ? 'ns-resize' : 'crosshair'
    }

    container.addEventListener('mousedown', handleMouseDown)
    container.addEventListener('mousemove', handleMouseMove)
    container.addEventListener('mouseleave', () => {
      container.style.cursor = 'crosshair'
    })

    return () => {
      container.removeEventListener('mousedown', handleMouseDown)
      container.removeEventListener('mousemove', handleMouseMove)
    }
  }, [moveDrag, commitDrag])

  const slDisplay = dragPreview?.target === 'sl' ? dragPreview.price : openTrade?.stopLoss
  const tpDisplay = dragPreview?.target === 'tp' ? dragPreview.price : openTrade?.takeProfit

  return (
    <div className="chart-wrap">
      <div ref={containerRef} className="chart-container" style={{ cursor: 'crosshair' }} />

      {openTrade && (
        <div className="chart-handles" aria-hidden="true">
          <div
            ref={(el) => {
              handleRefs.current.entry = el
            }}
            className="chart-handle entry"
          >
            <span className="chart-handle-tag">Entry</span>
            <span className="chart-handle-price mono">{openTrade.entryPrice.toFixed(dp)}</span>
          </div>
          {openTrade.stopLoss > 0 && (
            <div
              ref={(el) => {
                handleRefs.current.sl = el
              }}
              className={`chart-handle sl${dragPreview?.target === 'sl' ? ' dragging' : ''}`}
              onMouseDown={(e) => startHandleDrag('sl', e)}
              title="Drag to move stop loss"
            >
              <span className="chart-handle-tag">SL</span>
              <span className="chart-handle-price mono">
                {(slDisplay ?? 0).toFixed(dp)}
              </span>
            </div>
          )}
          {openTrade.takeProfit > 0 && (
            <div
              ref={(el) => {
                handleRefs.current.tp = el
              }}
              className={`chart-handle tp${dragPreview?.target === 'tp' ? ' dragging' : ''}`}
              onMouseDown={(e) => startHandleDrag('tp', e)}
              title="Drag to move take profit"
            >
              <span className="chart-handle-tag">TP</span>
              <span className="chart-handle-price mono">
                {(tpDisplay ?? 0).toFixed(dp)}
              </span>
            </div>
          )}
        </div>
      )}
    </div>
  )
}