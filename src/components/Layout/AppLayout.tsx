import { useEffect } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import Sidebar from './Sidebar'
import JournalAutoLogger from '../Journal/JournalAutoLogger'
import { useMarketStore } from '../../store/marketStore'
import Breadcrumbs from './Breadcrumbs'
import usePageMeta from '../../hooks/usePageMeta'
import { useUiStore } from '../../store/uiStore'

const ROUTE_LABELS: Record<string, string> = {
  '/dashboard': 'Dashboard',
  '/dashboard-preview': 'Dashboard (preview)',
  '/replay': 'Replay',
  '/statistics': 'Statistics',
  '/journal': 'Journal',
  '/scanner': 'Scanner',
  '/portfolio': 'Portfolio',
  '/progress': 'Progress',
  '/account': 'Account',
  '/upgrade': 'Upgrade',
  '/admin': 'Admin',
  '/admin-console': 'Admin Console',
}

export default function AppLayout() {
  const init = useMarketStore((s) => s.init)
  const location = useLocation()
  const collapsed = useUiStore((s) => s.sidebarCollapsed)

  // Load candles for the initial symbol once the authed shell mounts.
  useEffect(() => {
    void init()
  }, [init])

  const crumbs = ROUTE_LABELS[location.pathname]

  usePageMeta({
    title: crumbs ? `${crumbs} — FRBacktest` : 'FRBacktest',
    description: 'Trading replay, auto-journal, and edge analytics in your FRBacktest account.',
    path: location.pathname,
  })

  return (
    <div className={`app-layout ${collapsed ? 'sidebar-collapsed' : ''}`}>
      <Sidebar />
      <JournalAutoLogger />
      <main className="main-content" id="main-content" tabIndex={-1}>
        {crumbs && (
          <div className="app-breadcrumbs">
            <Breadcrumbs items={[{ label: crumbs }]} />
          </div>
        )}
        <Outlet />
      </main>
    </div>
  )
}
