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
