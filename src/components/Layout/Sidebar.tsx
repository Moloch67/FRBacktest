import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useMarketStore } from '../../store/marketStore'
import { INSTRUMENTS } from '../../data/instruments'
import { useAuthStore, usePlan, useIsAdmin } from '../../store/authStore'
import { PLANS, canUseMarket, hasFeature } from '../../config/plans'
import Icon, { type IconName } from '../ui/Icon'
import NotificationBell from '../Notifications/NotificationBell'

interface NavItem {
  path: string
  label: string
  icon: IconName
  /** Omitted for items every plan can reach. */
  feature?: Parameters<typeof hasFeature>[1]
}

const navItems: NavItem[] = [
  { path: '/dashboard', label: 'Dashboard', icon: 'dashboard' },
  { path: '/replay', label: 'Replay', icon: 'replay' },
  { path: '/journal', label: 'Journal', icon: 'journal' },
  { path: '/statistics', label: 'Statistics', icon: 'stats', feature: 'statistics' },
  { path: '/scanner', label: 'Scanner', icon: 'radar', feature: 'scanner' },
  { path: '/portfolio', label: 'Portfolio', icon: 'briefcase', feature: 'portfolio' },
  { path: '/progress', label: 'Progress', icon: 'trophy' },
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

  async function handleSignOut() {
    await signOut()
    navigate('/login', { replace: true })
  }

  return (
    <aside className="sidebar">
      <div className="sidebar-logo">FRBacktest</div>

      <div className="sidebar-top">
        <NotificationBell />
      </div>

      <nav className="sidebar-nav">
        {navItems.map((item) => {
          const locked = item.feature ? !hasFeature(plan, item.feature) : false
          return (
            <button
              key={item.path}
              className={`nav-item ${location.pathname === item.path ? 'active' : ''}`}
              onClick={() => navigate(item.path)}
            >
              <Icon name={item.icon} size={15} />
              <span>{item.label}</span>
              {locked && <Icon name="lock" size={12} className="nav-lock" />}
            </button>
          )
        })}

        {isAdmin && (
          <button
            className={`nav-item ${location.pathname === '/admin' ? 'active' : ''}`}
            onClick={() => navigate('/admin')}
          >
            <Icon name="admin" size={15} />
            <span>Admin</span>
          </button>
        )}

        <button
          className={`nav-item ${location.pathname === '/landing' ? 'active' : ''}`}
          onClick={() => navigate('/landing')}
        >
          <Icon name="home" size={15} />
          <span>Startseite</span>
        </button>
      </nav>

      <div className="sidebar-section">
        <div className="sidebar-section-title">Market</div>
        <select
          className="market-select"
          value={selectedSymbol}
          onChange={(e) => setSymbol(e.target.value)}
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
          {marketLoading
            ? 'Loading data…'
            : isRealData
              ? 'Dukascopy snapshot data'
              : 'Demo data (synthetic)'}
        </div>
      </div>

      <div className="sidebar-footer">
        <button className="plan-badge" onClick={() => navigate('/upgrade')}>
          <span className={`plan-dot plan-dot-${plan}`} />
          {PLANS[plan].name}
          {plan === 'free' && <span className="plan-upgrade">Upgrade</span>}
        </button>

        <div className="account-row">
          <button
            className="account-info"
            onClick={() => navigate('/account')}
            title="Account & data"
          >
            <div className="account-name">{profile?.display_name ?? 'Account'}</div>
            <div className="account-email">{profile?.email}</div>
          </button>
          <button className="icon-btn" onClick={handleSignOut} title="Sign out">
            <Icon name="logout" size={14} />
          </button>
        </div>

        <div className="sidebar-legal">
          <Link to="/impressum">Impressum</Link>
          <Link to="/datenschutz">Datenschutz</Link>
          <Link to="/agb">AGB</Link>
          <Link to="/cookies">Cookies</Link>
        </div>
      </div>
    </aside>
  )
}
