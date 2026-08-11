import { useEffect } from 'react'
import { BrowserRouter, Routes, Route, useLocation } from 'react-router-dom'
import AppLayout from './components/Layout/AppLayout'
import RequireAuth from './components/Auth/RequireAuth'
import RequireAdmin from './components/Auth/RequireAdmin'
import PlanGate from './components/Auth/PlanGate'
import LandingPage from './pages/LandingPage'
import DashboardPage from './pages/DashboardPage'
import DashboardPreviewPage from './pages/DashboardPreviewPage'
import ReplayPage from './pages/ReplayPage'
import StatisticsPage from './pages/StatisticsPage'
import JournalPage from './pages/JournalPage'
import ScannerPage from './pages/ScannerPage'
import PortfolioPage from './pages/PortfolioPage'
import ProgressPage from './pages/ProgressPage'
import LoginPage from './pages/LoginPage'
import SignupPage from './pages/SignupPage'
import ForgotPasswordPage from './pages/ForgotPasswordPage'
import ResetPasswordPage from './pages/ResetPasswordPage'
import UpgradePage from './pages/UpgradePage'
import AdminPage from './pages/AdminPage'
import SetupPage from './pages/SetupPage'
import ImpressumPage from './pages/legal/ImpressumPage'
import DatenschutzPage from './pages/legal/DatenschutzPage'
import AgbPage from './pages/legal/AgbPage'
import CookiePolicyPage from './pages/legal/CookiePolicyPage'
import WiderrufPage from './pages/legal/WiderrufPage'
import AccessibilityPage from './pages/legal/AccessibilityPage'
import AccountPage from './pages/AccountPage'
import AdminConsolePage from './pages/AdminConsolePage'
import ContactPage from './pages/ContactPage'
import ThankYouPage from './pages/ThankYouPage'
import NotFoundPage from './pages/NotFoundPage'
import CookieBanner from './components/CookieBanner'
import { useAuthStore } from './store/authStore'
import { isSupabaseConfigured } from './lib/supabase'
import { useConsentStore } from './store/consentStore'
import { initAnalytics, trackPageView } from './lib/analytics'

const legalPages = (
  <>
    <Route path="/legal-notice" element={<ImpressumPage />} />
    <Route path="/privacy" element={<DatenschutzPage />} />
    <Route path="/terms" element={<AgbPage />} />
    <Route path="/cookies" element={<CookiePolicyPage />} />
    <Route path="/withdrawal" element={<WiderrufPage />} />
    <Route path="/accessibility" element={<AccessibilityPage />} />
  </>
)

/** Tracks navigations in Google Analytics once consent has been given. */
function AnalyticsRouter() {
  const location = useLocation()
  const consent = useConsentStore((s) => s.consent)

  useEffect(() => {
    if (consent.analytics) trackPageView(location.pathname)
  }, [location.pathname, consent.analytics])

  return null
}

export default function App() {
  const init = useAuthStore((s) => s.init)
  const analytics = useConsentStore((s) => s.consent.analytics)

  // Loads the existing session and subscribes to auth changes for the app's life.
  useEffect(() => init(), [init])

  // GA4 loads lazily, only after the visitor opts in to analytics cookies.
  useEffect(() => {
    if (analytics) initAnalytics()
  }, [analytics])

  if (!isSupabaseConfigured) {
    // Legal pages stay reachable before Supabase is configured.
    return (
      <BrowserRouter>
        <Routes>
          {legalPages}
          <Route path="*" element={<SetupPage />} />
        </Routes>
        <CookieBanner />
      </BrowserRouter>
    )
  }

  return (
    <BrowserRouter>
      <AnalyticsRouter />
      <a className="skip-link" href="#main-content">
        Skip to content
      </a>
      <Routes>
        {/* Public */}
        <Route path="/" element={<LandingPage />} />
        <Route path="/landing" element={<LandingPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/signup" element={<SignupPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/reset-password" element={<ResetPasswordPage />} />
        <Route path="/contact" element={<ContactPage />} />
        <Route path="/contact/thank-you" element={<ThankYouPage />} />
        {legalPages}

        {/* Signed in */}
        <Route element={<RequireAuth />}>
          <Route element={<AppLayout />}>
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/dashboard-preview" element={<DashboardPreviewPage />} />
            <Route path="/replay" element={<ReplayPage />} />
            <Route
              path="/statistics"
              element={
                <PlanGate feature="statistics">
                  <StatisticsPage />
                </PlanGate>
              }
            />
            <Route path="/journal" element={<JournalPage />} />
            <Route
              path="/scanner"
              element={
                <PlanGate feature="scanner">
                  <ScannerPage />
                </PlanGate>
              }
            />
            <Route
              path="/portfolio"
              element={
                <PlanGate feature="portfolio">
                  <PortfolioPage />
                </PlanGate>
              }
            />
            <Route path="/progress" element={<ProgressPage />} />
            <Route path="/account" element={<AccountPage />} />
            <Route path="/upgrade" element={<UpgradePage />} />

            {/* Admins only */}
            <Route element={<RequireAdmin />}>
              <Route path="/admin" element={<AdminPage />} />
              <Route path="/admin-console" element={<AdminConsolePage />} />
            </Route>
          </Route>
        </Route>

        <Route path="*" element={<NotFoundPage />} />
      </Routes>
      <CookieBanner />
    </BrowserRouter>
  )
}
