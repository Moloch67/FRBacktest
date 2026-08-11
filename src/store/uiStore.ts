import { create } from 'zustand'
import { persist } from 'zustand/middleware'

interface UiStore {
  /** Collapsed sidebar shows icons only. Persisted so it survives reloads. */
  sidebarCollapsed: boolean
  toggleSidebar: () => void
}

export const useUiStore = create<UiStore>()(
  persist(
    (set) => ({
      sidebarCollapsed: false,
      toggleSidebar: () => set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),
    }),
    { name: 'frb:ui' }
  )
)
