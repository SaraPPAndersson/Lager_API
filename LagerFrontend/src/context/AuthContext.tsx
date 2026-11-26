import { useCallback, useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import * as api from '../api/authApi'
import { AuthContext } from './auth'
import type { UserInfo } from '../types/user'

// Håller reda på vem som är inloggad åt hela appen
export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserInfo | null>(null)
  const [loading, setLoading] = useState(true)

  // Vid start: kolla om det redan finns en giltig inloggningskaka
  useEffect(() => {
    api
      .getMe()
      .then(setUser)
      .catch(() => setUser(null))
      .finally(() => setLoading(false))
  }, [])

  const signIn = useCallback(async (email: string, password: string) => {
    await api.login(email, password)
    setUser(await api.getMe())
  }, [])

  const signOut = useCallback(async () => {
    await api.logout()
    setUser(null)
  }, [])

  return (
    <AuthContext.Provider value={{ user, loading, signIn, signOut }}>
      {children}
    </AuthContext.Provider>
  )
}
