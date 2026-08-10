import { create } from 'zustand'
import type { Session } from '@supabase/supabase-js'
import { supabase, isSupabaseConfigured } from '../lib/supabase'
import type { PlanTier, Profile } from '../types/auth'

interface AuthStore {
  session: Session | null
  profile: Profile | null
  /** True until the initial session lookup finishes -- gate routing on this. */
  loading: boolean
  error: string | null

  init: () => () => void
  signUp: (email: string, password: string, displayName: string) => Promise<void>
  signIn: (email: string, password: string) => Promise<void>
  signOut: () => Promise<void>
  resetPassword: (email: string) => Promise<void>
  refreshProfile: () => Promise<void>
  clearError: () => void
}

/**
 * TESTING: unlock every feature and market for all signed-in users.
 *
 * MUST stay false for production — it bypasses every plan gate. To re-enable
 * during development, flip this to true and run
 * supabase/migrations/0005_testing_unlock_all.sql so the database limits match.
 */
export const UNLOCK_ALL_FOR_TESTING = false

/**
 * A paid plan whose expiry has passed reads as free until the payment webhook
 * renews it. The database enforces the same rule (0002_plan_limits.sql).
 */
export function effectivePlan(profile: Profile | null): PlanTier {
  if (UNLOCK_ALL_FOR_TESTING && profile) return 'elite'
  if (!profile) return 'free'
  if (profile.plan_expires_at && new Date(profile.plan_expires_at) < new Date()) {
    return 'free'
  }
  return profile.plan
}

async function fetchProfile(userId: string): Promise<Profile | null> {
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .maybeSingle()

  if (error) {
    console.error('Failed to load profile:', error.message)
    return null
  }
  return data as Profile | null
}

export const useAuthStore = create<AuthStore>((set, get) => ({
  session: null,
  profile: null,
  loading: true,
  error: null,

  init: () => {
    if (!isSupabaseConfigured) {
      set({ loading: false })
      return () => {}
    }

    supabase.auth.getSession().then(async ({ data }) => {
      const session = data.session
      const profile = session ? await fetchProfile(session.user.id) : null
      set({ session, profile, loading: false })
    })

    // Fires on sign-in, sign-out, and token refresh. Refetching the profile
    // here is what makes an admin's plan change show up without a re-login.
    const { data: sub } = supabase.auth.onAuthStateChange(async (_event, session) => {
      const profile = session ? await fetchProfile(session.user.id) : null
      set({ session, profile, loading: false })
    })

    return () => sub.subscription.unsubscribe()
  },

  signUp: async (email, password, displayName) => {
    set({ error: null })
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { display_name: displayName } },
    })
    if (error) {
      set({ error: error.message })
      throw error
    }
    // The profile row is created by the on_auth_user_created trigger.
  },

  signIn: async (email, password) => {
    set({ error: null })
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) {
      set({ error: error.message })
      throw error
    }
  },

  signOut: async () => {
    await supabase.auth.signOut()
    set({ session: null, profile: null })
  },

  resetPassword: async (email) => {
    set({ error: null })
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/reset-password`,
    })
    if (error) {
      set({ error: error.message })
      throw error
    }
  },

  refreshProfile: async () => {
    const { session } = get()
    if (!session) return
    set({ profile: await fetchProfile(session.user.id) })
  },

  clearError: () => set({ error: null }),
}))

/** Convenience hooks so components don't re-derive this everywhere. */
export const usePlan = (): PlanTier => useAuthStore((s) => effectivePlan(s.profile))
export const useIsAdmin = (): boolean => useAuthStore((s) => s.profile?.role === 'admin')
