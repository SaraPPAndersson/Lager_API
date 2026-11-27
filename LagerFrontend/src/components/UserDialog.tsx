import { useEffect, useRef, useState } from 'react'
import type { SubmitEvent } from 'react'
import { registerUser } from '../api-clients/authApi'
import { ApiError } from '../api-clients/client'
import { useAuth } from '../auth/useAuth'
import PasswordInput from './PasswordInput'

interface Props {
  onClose: () => void
}

// Ruta där en Admin skapar en ny användare med roll
export default function UserDialog({ onClose }: Props) {
  const { signOut } = useAuth()
  const dialogRef = useRef<HTMLDialogElement>(null)
  const [email, setEmail] = useState('')
  const [fullName, setFullName] = useState('')
  const [password, setPassword] = useState('')
  const [role, setRole] = useState('Lagerpersonal')
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  // Öppnar rutan som en modal när den visas
  useEffect(() => {
    dialogRef.current?.showModal()
  }, [])

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)
    setSuccess(null)
    setSubmitting(true)
    try {
      await registerUser(email, fullName, password, role)
      // Rutan stannar öppen, så att man kan skapa fler. Fälten töms.
      setSuccess(`Användaren ${email.trim()} skapades som ${role}.`)
      setEmail('')
      setFullName('')
      setPassword('')
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        void signOut()
        return
      }
      setError(err instanceof ApiError ? err.message : 'Något gick fel. Försök igen.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <dialog ref={dialogRef} onClose={onClose}>
      <form className="dialog-form" onSubmit={handleSubmit}>
        <h2>Ny användare</h2>

        <div className="field">
          <label htmlFor="user-email">E-post</label>
          <input
            id="user-email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="off"
            required
            autoFocus
          />
        </div>

        <div className="field">
          <label htmlFor="user-name">Namn</label>
          <input
            id="user-name"
            type="text"
            maxLength={100}
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            autoComplete="off"
            required
          />
        </div>

        <PasswordInput
          id="user-password"
          label="Lösenord"
          value={password}
          onChange={setPassword}
          autoComplete="new-password"
        />

        <div className="field">
          <label htmlFor="user-role">Roll</label>
          <select id="user-role" value={role} onChange={(e) => setRole(e.target.value)}>
            <option value="Lagerpersonal">Lagerpersonal</option>
            <option value="Admin">Admin</option>
          </select>
        </div>

        {success && (
          <p className="notice" role="status">
            {success}
          </p>
        )}

        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}

        <div className="dialog-actions">
          <button type="button" className="secondary" onClick={() => dialogRef.current?.close()}>
            Stäng
          </button>
          <button type="submit" disabled={submitting}>
            {submitting ? 'Skapar...' : 'Skapa användare'}
          </button>
        </div>
      </form>
    </dialog>
  )
}
