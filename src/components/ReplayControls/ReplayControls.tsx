import { useEffect, useRef, useState } from 'react'
import { useReplayStore } from '../../store/replayStore'
import { useMarketStore } from '../../store/marketStore'
import Icon from '../ui/Icon'
import { HOTKEYS } from '../../hooks/useReplayHotkeys'

const speeds = [1, 2, 5, 10, 50]

export default function ReplayControls() {
  const {
    isPlaying, speed, currentIndex, startIndex,
    togglePlay, stepForward, stepBackward, setSpeed, jumpTo, reset,
  } = useReplayStore()
  const market = useMarketStore((s) => s.market)
  const [jumpInput, setJumpInput] = useState('')
  const tickRef = useRef<ReturnType<typeof setInterval> | null>(null)

  useEffect(() => {
    if (isPlaying) {
      const interval = Math.max(50, Math.floor(1000 / speed))
      tickRef.current = setInterval(() => {
        useReplayStore.getState().tick()
      }, interval)
    } else {
      if (tickRef.current) clearInterval(tickRef.current)
      tickRef.current = null
    }
    return () => {
      if (tickRef.current) clearInterval(tickRef.current)
    }
  }, [isPlaying, speed])

  const totalCandles = market.data.length
  const progress = totalCandles > 0 ? ((currentIndex - startIndex) / (totalCandles - startIndex)) * 100 : 0

  const candle = market.data[currentIndex]
  const dateStr = candle
    ? new Date(candle.time).toLocaleDateString('en-US', {
        year: 'numeric', month: 'short', day: 'numeric',
      })
    : ''
  const timeStr = candle
    ? new Date(candle.time).toLocaleTimeString('en-US', {
        hour: '2-digit', minute: '2-digit',
      })
    : ''

  const handleJump = () => {
    const val = parseInt(jumpInput)
    if (!isNaN(val) && val >= 0 && val < totalCandles) {
      jumpTo(val)
      setJumpInput('')
    }
  }

  const handleSliderChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const idx = startIndex + Math.floor(
      (parseInt(e.target.value) / 100) * (totalCandles - startIndex)
    )
    jumpTo(idx)
  }

  return (
    <div className="replay-controls">
      <div className="replay-progress">
        <input
          type="range"
          min={0}
          max={100}
          value={Math.round(progress)}
          onChange={handleSliderChange}
          className="progress-slider"
        />
        <div className="progress-labels">
          <span>{dateStr} {timeStr}</span>
          <span>Candle {currentIndex - startIndex + 1} / {totalCandles - startIndex}</span>
        </div>
      </div>

      <div className="replay-buttons">
        <button className="ctrl-btn" onClick={stepBackward} title="Step back">
          <Icon name="skipBack" size={14} />
        </button>
        <button
          className="ctrl-btn play-btn"
          onClick={togglePlay}
          title={isPlaying ? 'Pause' : 'Play'}
        >
          <Icon name={isPlaying ? 'pause' : 'play'} size={14} filled={!isPlaying} />
        </button>
        <button className="ctrl-btn" onClick={stepForward} title="Step forward">
          <Icon name="skipForward" size={14} />
        </button>

        <div className="speed-control">
          {speeds.map((s) => (
            <button
              key={s}
              className={`speed-btn ${speed === s ? 'active' : ''}`}
              onClick={() => setSpeed(s)}
            >
              {s}x
            </button>
          ))}
        </div>

        <div className="jump-control">
          <input
            type="number"
            placeholder="Candle #"
            value={jumpInput}
            onChange={(e) => setJumpInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleJump()}
            className="jump-input"
          />
          <button className="ctrl-btn" onClick={handleJump} title="Jump">Go</button>
        </div>

        <button className="ctrl-btn reset-btn" onClick={reset} title="Reset replay">
          <Icon name="rewind" size={14} />
        </button>
      </div>

      <div className="hotkeys">
        {HOTKEYS.map((h) => (
          <span key={h.keys} className="hotkey" title={h.label}>
            <kbd>{h.keys}</kbd>
            {h.label}
          </span>
        ))}
      </div>
    </div>
  )
}
