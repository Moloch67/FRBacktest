import { useEffect } from 'react'
import { useReplayStore } from '../store/replayStore'

export interface Hotkey {
  keys: string
  label: string
}

/** Shown in the shortcuts hint on the replay page. */
export const HOTKEYS: Hotkey[] = [
  { keys: 'Space', label: 'Play / pause' },
  { keys: '→', label: 'Step forward' },
  { keys: '←', label: 'Step back' },
  { keys: '⇧ →', label: 'Jump 10 candles' },
  { keys: '1 – 5', label: 'Set speed' },
  { keys: 'R', label: 'Reset replay' },
]

const SPEEDS = [1, 2, 5, 10, 50]

/**
 * Keyboard control for the replay. Bound to window so it works wherever focus
 * is, except inside a form field -- typing "1" in the quantity box shouldn't
 * change the replay speed.
 */
export function useReplayHotkeys() {
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const el = e.target as HTMLElement | null
      if (
        el &&
        (el.tagName === 'INPUT' ||
          el.tagName === 'TEXTAREA' ||
          el.tagName === 'SELECT' ||
          el.isContentEditable)
      ) {
        return
      }
      if (e.metaKey || e.ctrlKey || e.altKey) return

      const store = useReplayStore.getState()

      switch (e.key) {
        case ' ':
          e.preventDefault()
          store.togglePlay()
          break
        case 'ArrowRight':
          e.preventDefault()
          if (e.shiftKey) store.jumpTo(store.currentIndex + 10)
          else store.stepForward()
          break
        case 'ArrowLeft':
          e.preventDefault()
          if (e.shiftKey) store.jumpTo(store.currentIndex - 10)
          else store.stepBackward()
          break
        case 'r':
        case 'R':
          store.reset()
          break
        default: {
          const n = Number(e.key)
          if (n >= 1 && n <= SPEEDS.length) store.setSpeed(SPEEDS[n - 1])
        }
      }
    }

    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])
}
