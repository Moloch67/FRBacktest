import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { IconName } from '../components/ui/Icon'

export interface AppNotification {
  id: string
  icon: IconName
  title: string
  body: string
  /** Route to open when clicked, e.g. '/journal'. */
  link?: string
  time: number
  read: boolean
}

interface NotificationStore {
  notifications: AppNotification[]
  notify: (n: Omit<AppNotification, 'id' | 'time' | 'read'>) => void
  markRead: (id: string) => void
  markAllRead: () => void
  dismiss: (id: string) => void
}

const MAX = 30

export const useNotificationStore = create<NotificationStore>()(
  persist(
    (set) => ({
      notifications: [],

      notify: (n) =>
        set((s) => ({
          notifications: [
            { ...n, id: crypto.randomUUID(), time: Date.now(), read: false },
            ...s.notifications,
          ].slice(0, MAX),
        })),

      markRead: (id) =>
        set((s) => ({
          notifications: s.notifications.map((x) =>
            x.id === id ? { ...x, read: true } : x
          ),
        })),

      markAllRead: () =>
        set((s) => ({
          notifications: s.notifications.map((x) => ({ ...x, read: true })),
        })),

      dismiss: (id) =>
        set((s) => ({
          notifications: s.notifications.filter((x) => x.id !== id),
        })),
    }),
    { name: 'frb:notifications' }
  )
)
