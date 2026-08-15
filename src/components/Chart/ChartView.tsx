import { useEffect, useRef, useCallback } from 'react'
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

const C = {
  bg: '#0a0d12',
  text: '#7c8695',
  grid: '#1e2631',
  up: '#37c465',
  down: '#f0575d',
  entry: '#4f8dff',
  sl: '#f0575d',
  tp: '#37c465',
  slDrag: '#ff6b6b',
  tpDrag: '#4ade80',
}

type DragTarget = 'sl' | 'tp' | null

export default function ChartView() {
  const containerRef = useRef<HTMLDivElement>(null)
  const chartRef = useRef<IChartApi | null>(null)
  const seriesRef = useRef<ISeriesApi<'Candlestick'> | null>(null)
  const markersRef = useRef<ISeriesMarkersPluginApi<Time> | null>(null)
  const priceLinesRef = useRef<IPriceLine[]>([])
  const userMovedRef = useRef(false)
  
  const dragRef = useRef<{
    target: DragTarget
    startY: number
    startPrice: number
    currentPrice: number
  }>({
    target: null,
    startY: 0,
    startPrice: 0,
    currentPrice: 0,
  })

  const market = useMarketStore((s) => s.market)
  const currentIndex = useReplayStore((s) => s.currentIndex)
  const openTrades = useTradeStore((s) => s.openTrades)
  const closedTrades = useTradeStore((s) => s.closedTrades)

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
        vertLine: { color: '#3a3a42', labelBackgroundColor: '#2e2e34' },
        horzLine: { color: '#3a3a42', labelBackgroundColor: '#2e2e34' },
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
      priceLineColor: '#4a4a52',
      priceLineStyle: LineStyle.Dotted,
    })

    chartRef.current = chart
    seriesRef.current = candleSeries
    markersRef.current = createSeriesMarkers(candleSeries, [])

    chart.timeScale().subscribeVisibleLogicalRangeChange(() => {
      userMovedRef.current = true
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
  }, [])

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
  }, [market.data, currentIndex])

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
  }, [openTrades])

  useEffect(() => {
    if (!markersRef.current) return

    const markers: SeriesMarker<Time>[] = []

    for (const t of closedTrades) {
      markers.push({
        time: (t.entryTime / 1000) as Time,
        position: t.type === 'long' ? 'belowBar' : 'aboveBar',
        color: '#6a6a73',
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
      const pos = getMousePos(e)
      const target = findNearbyLine(pos.y)
      
      if (target) {
        e.preventDefault()
        const trade = useTradeStore.getState().openTrades[0]
        if (!trade) return

        dragRef.current = {
          target,
          startY: pos.y,
          startPrice: target === 'sl' ? trade.stopLoss : trade.takeProfit,
          currentPrice: target === 'sl' ? trade.stopLoss : trade.takeProfit,
        }

        container.style.cursor = 'ns-resize'
      }
    }

    const handleMouseMove = (e: MouseEvent) => {
      const pos = getMousePos(e)
      
      if (dragRef.current.target) {
        const price = series.coordinateToPrice(pos.y)
        if (price === null || price === undefined) return

        dragRef.current.currentPrice = price

        const lineIndex = dragRef.current.target === 'sl' ? 1 : 2
        const line = priceLinesRef.current[lineIndex]
        if (line) {
          line.applyOptions({
            price,
            color: dragRef.current.target === 'sl' ? C.slDrag : C.tpDrag,
            lineWidth: 2,
          })
        }
      } else {
        const target = findNearbyLine(pos.y)
        container.style.cursor = target ? 'ns-resize' : 'crosshair'
      }
    }

    const handleMouseUp = () => {
      if (dragRef.current.target) {
        const trade = useTradeStore.getState().openTrades[0]
        if (!trade) return

        const lineIndex = dragRef.current.target === 'sl' ? 1 : 2
        const line = priceLinesRef.current[lineIndex]
        
        if (line) {
          const newPrice = dragRef.current.currentPrice
          if (dragRef.current.target === 'sl') {
            useTradeStore.getState().updateSLTP(trade.id, newPrice, trade.takeProfit)
          } else {
            useTradeStore.getState().updateSLTP(trade.id, trade.stopLoss, newPrice)
          }

          line.applyOptions({
            color: dragRef.current.target === 'sl' ? C.sl : C.tp,
            lineWidth: 1,
          })
        }

        dragRef.current = { target: null, startY: 0, startPrice: 0, currentPrice: 0 }
        container.style.cursor = 'crosshair'
      }
    }

    container.addEventListener('mousedown', handleMouseDown)
    container.addEventListener('mousemove', handleMouseMove)
    container.addEventListener('mouseup', handleMouseUp)
    container.addEventListener('mouseleave', handleMouseUp)

    return () => {
      container.removeEventListener('mousedown', handleMouseDown)
      container.removeEventListener('mousemove', handleMouseMove)
      container.removeEventListener('mouseup', handleMouseUp)
      container.removeEventListener('mouseleave', handleMouseUp)
    }
  }, [])

  return (
    <div className="chart-wrap">
      <div ref={containerRef} className="chart-container" style={{ cursor: 'crosshair' }} />
    </div>
  )
}
