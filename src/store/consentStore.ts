import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export interface CookieConsent {
  /** Storage needed for the app to function (session, preferences). */
  necessary: true
  /** Whether analytics cookies (Google Analytics 4) are allowed. */
  analytics: boolean
  /** Whether the visitor has made a decision (banner hidden once true). */
  decisionMade: boolean
  savedAt: string | null
}

interface ConsentStore {
  consent: CookieConsent
  /** Accepts everything, including analytics/tracking cookies. */
  acceptAll: () => void
  /** Accepts necessary cookies only. */
  acceptNecessary: () => void
  /** Show the banner again (e.g. from the cookie settings page). */
  revoke: () => void
}

export const CONSENT_KEY = 'frb:cookie-consent'

const initialConsent: CookieConsent = {
  necessary: true,
  analytics: false,
  decisionMade: false,
  savedAt: null,
}

export const useConsentStore = create<ConsentStore>()(
  persist(
    (set) => ({
      consent: initialConsent,
      acceptAll: () =>
        set({
          consent: { ...initialConsent, analytics: true, decisionMade: true, savedAt: new Date().toISOString() },
        }),
      acceptNecessary: () =>
        set({
          consent: { ...initialConsent, decisionMade: true, savedAt: new Date().toISOString() },
        }),
      /** Show the banner again (e.g. from the cookie settings page). */
      revoke: () => set({ consent: { ...initialConsent, savedAt: null } }),
    }),
    { name: CONSENT_KEY },
  ),
)
