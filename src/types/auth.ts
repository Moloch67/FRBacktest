export type PlanTier = 'free' | 'pro' | 'elite'
export type UserRole = 'user' | 'admin'

export interface Profile {
  id: string
  email: string
  display_name: string | null
  plan: PlanTier
  role: UserRole
  plan_expires_at: string | null
  created_at: string
  updated_at: string
}

export interface SavedSession {
  id: string
  user_id: string
  name: string
  symbol: string
  trades: unknown[]
  created_at: string
  updated_at: string
}
