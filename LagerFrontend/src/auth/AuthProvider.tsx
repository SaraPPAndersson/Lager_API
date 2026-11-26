import { useCallback, useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import * as api from '../api-clients/authApi'
import { ApiError } from '../api-clients/client'
import { AuthContext } from './useAuth'
import type { UserInfo } from '../models/user'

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
    const me = await api.getMe()

    // Inloggningen lyckades men kakan följde inte med: visa ett fel i stället för att inget händer
    if (!me) {
      throw new ApiError(
        0,
        'Inloggningen lyckades, men webbläsaren sparade inte inloggningskakan. Kontrollera att anropen går via samma adress som sidan.',
      )
    }
    setUser(me)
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
