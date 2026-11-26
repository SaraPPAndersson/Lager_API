import { createContext, useContext } from 'react'
import type { UserInfo } from '../models/user'

export interface AuthState {
  user: UserInfo | null
  loading: boolean
  signIn: (email: string, password: string) => Promise<void>
  signOut: () => Promise<void>
}

export const AuthContext = createContext<AuthState | null>(null)

// Hämtar inloggningsläget i valfri komponent
export function useAuth(): AuthState {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth måste användas inom AuthProvider')
  return context
}
