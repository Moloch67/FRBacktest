import { create } from 'zustand'
import { useMarketStore } from './marketStore'

interface ReplayStore {
  isPlaying: boolean
  currentIndex: number
  speed: number
  startIndex: number
  play: () => void
  pause: () => void
  togglePlay: () => void
  stepForward: () => void
  stepBackward: () => void
  jumpTo: (index: number) => void
  setSpeed: (speed: number) => void
  tick: () => void
  setStartIndex: (index: number) => void
  restore: (startIndex: number, currentIndex: number) => void
  reset: () => void
}

export const useReplayStore = create<ReplayStore>((set, get) => ({
  isPlaying: false,
  currentIndex: 100,
  speed: 1,
  startIndex: 100,

  play: () => set({ isPlaying: true }),
  pause: () => set({ isPlaying: false }),
  togglePlay: () => set((s) => ({ isPlaying: !s.isPlaying })),

  stepForward: () => {
    const market = useMarketStore.getState().market
    set((s) => ({
      currentIndex: Math.min(s.currentIndex + 1, market.data.length - 1),
    }))
  },

  stepBackward: () => {
    set((s) => ({
      currentIndex: Math.max(s.currentIndex - 1, s.startIndex),
    }))
  },

  jumpTo: (index: number) => {
    const market = useMarketStore.getState().market
    set({ currentIndex: Math.max(100, Math.min(index, market.data.length - 1)) })
  },

  setSpeed: (speed: number) => set({ speed }),

  tick: () => {
    const { isPlaying, currentIndex, speed } = get()
    if (!isPlaying) return
    const market = useMarketStore.getState().market
    const advance = speed >= 10 ? 10 : speed >= 5 ? 5 : speed >= 2 ? 2 : 1
    const next = currentIndex + advance
    if (next >= market.data.length - 1) {
      set({ isPlaying: false, currentIndex: market.data.length - 1 })
    } else {
      set({ currentIndex: next })
    }
  },

  setStartIndex: (index: number) => {
    set({ startIndex: Math.max(100, index), currentIndex: Math.max(100, index) })
  },

  /** Jump straight to a saved position, without the clamping setStartIndex does. */
  restore: (startIndex: number, currentIndex: number) => {
    set({
      isPlaying: false,
      startIndex: Math.max(100, startIndex),
      currentIndex: Math.max(100, currentIndex),
    })
  },

  reset: () => {
    set({ isPlaying: false, currentIndex: 100, speed: 1, startIndex: 100 })
  },
}))
