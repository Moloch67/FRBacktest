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
  bg: '#0c0c0e',
  text: '#9d9da6',
  grid: '#222226',
  up: '#3fb950',
  down: '#e5484d',
  entry: '#5b8cf5',
}

export default function ChartView() {
  const containerRef = useRef<HTMLDivElement>(null)
  const chartRef = useRef<IChartApi | null>(null)
  const seriesRef = useRef<ISeriesApi<'Candlestick'> | null>(null)
  const markersRef = useRef<ISeriesMarkersPluginApi<Time> | null>(null)
  const priceLinesRef = useRef<IPriceLine[]>([])
  // The replay should only ever move forward on its own; keep the chart from
  // refitting once the user has panned or zoomed.
  const userMovedRef = useRef(false)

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

    // Click a candle to scrub the replay there. This used to be wired to
    // subscribeCrosshairMove, which meant simply moving the mouse across the
    // chart dragged the replay head with it.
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

  // Reset the view when the market changes -- the old range is meaningless.
  useEffect(() => {
    userMovedRef.current = false
  }, [market.symbol])

  // Candles up to the replay head.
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

  // Entry / stop / target as real price lines on the open position.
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
    if (trade.stopLoss) add(trade.stopLoss, C.down, 'SL')
    if (trade.takeProfit) add(trade.takeProfit, C.up, 'TP')
  }, [openTrades])

  // Entry and exit markers for everything that's happened so far.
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

    // The plugin requires markers in ascending time order.
    markers.sort((a, b) => (a.time as number) - (b.time as number))
    markersRef.current.setMarkers(markers)
  }, [closedTrades, openTrades])

  return (
    <div className="chart-wrap">
      <div ref={containerRef} className="chart-container" />
    </div>
  )
}
