import { useEffect, useState } from 'react'
import { supabase } from './supabase'

/**
 * Landing-page texts editable from the admin console
 * (/admin-console -> Site content). Values are stored in site_settings and
 * fall back to these defaults when the database is unreachable or a key is
 * missing.
 */
export const SITE_SETTING_KEYS: { key: string; label: string; multiline: boolean }[] = [
  { key: 'heroTitle', label: 'Hero title', multiline: true },
  { key: 'heroSubtitle', label: 'Hero subtitle', multiline: false },
  { key: 'heroMicro', label: 'Hero micro-note', multiline: false },
  { key: 'featuresTitle', label: 'Features heading', multiline: false },
  { key: 'pricingTitle', label: 'Pricing heading', multiline: false },
  { key: 'pricingSubtitle', label: 'Pricing sub-heading', multiline: false },
  { key: 'pricingNote', label: 'Pricing note', multiline: false },
  { key: 'ctaTitle', label: 'CTA title', multiline: false },
  { key: 'ctaSubtitle', label: 'CTA subtitle', multiline: false },
  { key: 'footerNote', label: 'Footer note', multiline: false },
  { key: 'disclaimer', label: 'Legal disclaimer', multiline: true },
]

export const SITE_SETTING_DEFAULTS: Record<string, string> = {
  heroTitle: 'Learn the market\nwithout paying tuition',
  heroSubtitle:
    'Replay real sessions candle by candle, take the trades you would have taken, and find out what your strategy actually does — before it costs you anything.',
  heroMicro: 'Free plan, no card required.',
  featuresTitle: 'Everything you need to practise properly',
  pricingTitle: 'Start free, upgrade when it pays for itself',
  pricingSubtitle: 'No trial timer. The free plan stays free.',
  pricingNote: "Paid plans aren't purchasable yet — everyone starts on Free.",
  ctaTitle: 'Your next hundred trades can be free',
  ctaSubtitle: 'Set up an account and run your first session in about a minute.',
  footerNote: 'Practice environment only. Nothing here is financial advice.',
  disclaimer:
    'Hypothetical performance disclaimer: Backtesting results are generated from historical data and simulations. They do not represent live trading and do not account for real order execution, slippage or fees. Past results are no guarantee of future performance. Trading foreign exchange, CFDs and other leveraged instruments carries a high risk of losing all of your capital.',
}

let cache: Record<string, string> | null = null
let fetchStarted = false
const pending: ((s: Record<string, string>) => void)[] = []

async function load(): Promise<Record<string, string>> {
  const { data } = await supabase
    .from('site_settings')
    .select('key,value')
    .limit(200)
  const merged = { ...SITE_SETTING_DEFAULTS }
  for (const row of data ?? []) {
    if (typeof row.key === 'string' && typeof row.value === 'string') {
      merged[row.key] = row.value
    }
  }
  return merged
}

/** Shared one-time fetch; every consumer gets the same snapshot. */
function ensureLoaded(): Promise<Record<string, string>> {
  if (cache) return Promise.resolve(cache)
  if (fetchStarted) {
    return new Promise((resolve) => pending.push(resolve))
  }
  fetchStarted = true
  return load().then((s) => {
    cache = s
    pending.forEach((resolve) => resolve(s))
    pending.length = 0
    return s
  })
}

export function useSiteSettings(): { settings: Record<string, string>; ready: boolean } {
  const [settings, setSettings] = useState<Record<string, string>>(SITE_SETTING_DEFAULTS)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    let alive = true
    void ensureLoaded().then((s) => {
      if (!alive) return
      setSettings(s)
      setReady(true)
    })
    return () => {
      alive = false
    }
  }, [])

  return { settings, ready }
}
