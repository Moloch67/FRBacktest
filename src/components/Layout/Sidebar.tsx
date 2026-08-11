import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useMarketStore } from '../../store/marketStore'
import { INSTRUMENTS } from '../../data/instruments'
import { useAuthStore, usePlan, useIsAdmin } from '../../store/authStore'
import { PLANS, canUseMarket, hasFeature } from '../../config/plans'
import { useUiStore } from '../../store/uiStore'
import Icon, { type IconName } from '../ui/Icon'
import NotificationBell from '../Notifications/NotificationBell'
import './sidebar.css'

interface NavItem {
  path: string
  label: string
  icon: IconName
  /** Omitted for items every plan can reach. */
  feature?: Parameters<typeof hasFeature>[1]
}

interface NavGroup {
  title: string
  items: NavItem[]
}

const navGroups: NavGroup[] = [
  {
    title: 'Trade',
    items: [
      { path: '/dashboard', label: 'Dashboard', icon: 'dashboard' },
      { path: '/replay', label: 'Replay', icon: 'replay' },
      { path: '/journal', label: 'Journal', icon: 'journal' },
    ],
  },
  {
    title: 'Analyze',
    items: [
      { path: '/statistics', label: 'Statistics', icon: 'stats', feature: 'statistics' },
      { path: '/scanner', label: 'Scanner', icon: 'radar', feature: 'scanner' },
      { path: '/portfolio', label: 'Portfolio', icon: 'briefcase', feature: 'portfolio' },
      { path: '/progress', label: 'Progress', icon: 'trophy' },
    ],
  },
]

export default function Sidebar() {
  const location = useLocation()
  const navigate = useNavigate()
  const { selectedSymbol, setSymbol } = useMarketStore()
  const marketLoading = useMarketStore((s) => s.loading)
  const isRealData = useMarketStore((s) => s.isRealData)
  const profile = useAuthStore((s) => s.profile)
  const signOut = useAuthStore((s) => s.signOut)
  const plan = usePlan()
  const isAdmin = useIsAdmin()
  const collapsed = useUiStore((s) => s.sidebarCollapsed)
  const toggleSidebar = useUiStore((s) => s.toggleSidebar)

  async function handleSignOut() {
    await signOut()
    navigate('/login', { replace: true })
  }

  function renderItem(item: NavItem) {
    const locked = item.feature ? !hasFeature(plan, item.feature) : false
    const active = location.pathname === item.path
    return (
      <button
        key={item.path}
        className={`nav-item ${active ? 'active' : ''}`}
        onClick={() => navigate(item.path)}
        title={collapsed ? item.label : undefined}
      >
        <Icon name={item.icon} size={16} />
        <span className="nav-label">{item.label}</span>
        {locked && <Icon name="lock" size={12} className="nav-lock" />}
      </button>
    )
  }

  return (
    <aside className="sidebar">
      <div className="sidebar-head">
        <div className="sidebar-logo">
          <span className="sidebar-logo-mark">FR</span>
          <span className="sidebar-logo-text">FRBacktest</span>
        </div>
        <div className="sidebar-head-actions">
          <NotificationBell />
          <button
            className="sidebar-toggle"
            onClick={toggleSidebar}
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            <Icon name={collapsed ? 'chevronRight' : 'chevronLeft'} size={15} />
          </button>
        </div>
      </div>

      <nav className="sidebar-nav">
        {navGroups.map((group) => (
          <div key={group.title} className="nav-group">
            <div className="nav-group-title">{group.title}</div>
            {group.items.map(renderItem)}
          </div>
        ))}

        {isAdmin && (
          <div className="nav-group">
            <div className="nav-group-title">System</div>
            <button
              className={`nav-item ${location.pathname === '/admin' ? 'active' : ''}`}
              onClick={() => navigate('/admin')}
              title={collapsed ? 'Admin' : undefined}
            >
              <Icon name="admin" size={16} />
              <span className="nav-label">Admin</span>
            </button>
          </div>
        )}

        <div className="nav-group">
          <button
            className={`nav-item ${location.pathname === '/landing' ? 'active' : ''}`}
            onClick={() => navigate('/landing')}
            title={collapsed ? 'Home' : undefined}
          >
            <Icon name="home" size={16} />
            <span className="nav-label">Home</span>
          </button>
        </div>
      </nav>

      <div className="sidebar-section">
        <div className="sidebar-section-title">Market</div>
        <select
          className="market-select"
          value={selectedSymbol}
          onChange={(e) => setSymbol(e.target.value)}
          title={collapsed ? selectedSymbol : undefined}
        >
          {INSTRUMENTS.map((m) => {
            const locked = !canUseMarket(plan, m.symbol)
            return (
              <option key={m.symbol} value={m.symbol} disabled={locked}>
                {m.symbol}
                {locked ? ' — locked' : ''}
              </option>
            )
          })}
        </select>
        <div className={`data-tag ${isRealData ? 'real' : 'demo'}`}>
          <span className="data-tag-text">
            {marketLoading
              ? 'Loading data…'
              : isRealData
                ? 'Dukascopy snapshot data'
                : 'Demo data (synthetic)'}
          </span>
        </div>
      </div>

      <div className="sidebar-footer">
        <button className="plan-badge" onClick={() => navigate('/upgrade')} title={collapsed ? PLANS[plan].name : undefined}>
          <span className={`plan-dot plan-dot-${plan}`} />
          <span className="plan-badge-name">{PLANS[plan].name}</span>
          {plan === 'free' && <span className="plan-upgrade">Upgrade</span>}
        </button>

        <div className="account-row">
          <button
            className="account-info"
            onClick={() => navigate('/account')}
            title="Account & data"
          >
            <span className="account-avatar">
              {(profile?.display_name ?? profile?.email ?? 'A').slice(0, 1).toUpperCase()}
            </span>
            <span className="account-meta">
              <span className="account-name">{profile?.display_name ?? 'Account'}</span>
              <span className="account-email">{profile?.email}</span>
            </span>
          </button>
          <button className="icon-btn" onClick={handleSignOut} title="Sign out">
            <Icon name="logout" size={14} />
          </button>
        </div>

        <div className="sidebar-legal">
          <Link to="/legal-notice">Legal Notice</Link>
          <Link to="/privacy">Privacy</Link>
          <Link to="/terms">Terms</Link>
          <Link to="/cookies">Cookies</Link>
        </div>
      </div>
    </aside>
  )
}
