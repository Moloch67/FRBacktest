/**
 * Google Analytics 4, loaded lazily and only after the visitor has opted in
 * via the cookie banner (DSGVO/TTDSG: no tracking without consent).
 *
 * Set VITE_GA_MEASUREMENT_ID in .env(.local) / Vercel to enable.
 */

const MEASUREMENT_ID = import.meta.env.VITE_GA_MEASUREMENT_ID as string | undefined

declare global {
  interface Window {
    dataLayer?: unknown[]
    gtag?: (...args: unknown[]) => void
  }
}

export function isAnalyticsEnabled() {
  return Boolean(MEASUREMENT_ID)
}

export function initAnalytics() {
  if (!MEASUREMENT_ID || window.gtag) return
  window.dataLayer = window.dataLayer || []
  window.gtag = function gtag() {
    // eslint-disable-next-line prefer-rest-params
    window.dataLayer!.push(arguments)
  }
  const script = document.createElement('script')
  script.async = true
  script.src = `https://www.googletagmanager.com/gtag/js?id=${MEASUREMENT_ID}`
  document.head.appendChild(script)
  window.gtag?.('js', new Date())
  window.gtag?.('config', MEASUREMENT_ID, { anonymize_ip: true })
}

export function trackPageView(path: string) {
  if (!window.gtag) return
  window.gtag('event', 'page_view', {
    page_path: path,
    page_location: window.location.href,
    page_title: document.title,
  })
}
