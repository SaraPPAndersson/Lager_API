import { useState } from 'react'
import type { SubmitEvent } from 'react'
import { useAuth } from '../auth/useAuth'
import { ApiError } from '../api-clients/client'
import Brand from '../components/Brand'
import PasswordInput from '../components/PasswordInput'

export default function LoginPage() {
  const { signIn } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)
    setSubmitting(true)
    try {
      await signIn(email, password)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Något gick fel. Försök igen.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <main className="login">
      <div className="login-inner">
        <Brand size="large" />

        <form className="card" onSubmit={handleSubmit}>
          <h1>Logga in</h1>

          <label>
            E-post
            <input
              type="email"
              placeholder="namn@exempel.se"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="username"
              required
              autoFocus
            />
          </label>

          <PasswordInput
            id="password"
            label="Lösenord"
            value={password}
            onChange={setPassword}
            autoComplete="current-password"
          />

          {error && (
            <div className="alert" role="alert">
              {error}
            </div>
          )}

          <button type="submit" disabled={submitting}>
            {submitting ? 'Loggar in...' : 'Logga in'}
          </button>
        </form>

        <p className="login-note">
          Inloggning med ASP.NET Core Identity. Konton skapas av en Admin.
        </p>
      </div>
    </main>
  )
}
