import type { UserInfo } from '../models/user'
import { ApiError, request, sendJson } from './client'

export async function login(email: string, password: string): Promise<void> {
  const response = await request('/Auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  })
  if (response.ok) return

  // 401 = fel e-post eller lösenord, 400 = ogiltig indata
  const message =
    response.status === 401 || response.status === 400
      ? 'Fel e-post eller lösenord.'
      : 'Något gick fel. Försök igen.'
  throw new ApiError(response.status, message)
}

// Returnerar null om ingen är inloggad (401)
export async function getMe(): Promise<UserInfo | null> {
  const response = await request('/Auth/me')
  if (response.status === 401) return null
  if (!response.ok) throw new ApiError(response.status, 'Kunde inte hämta användaren.')
  return (await response.json()) as UserInfo
}

export async function logout(): Promise<void> {
  await request('/Auth/logout', { method: 'POST' })
}

// Skapar en ny användare (bara Admin). Lösenordsreglerna kontrolleras av API:et.
export async function registerUser(
  email: string,
  fullName: string,
  password: string,
  role: string,
): Promise<void> {
  await sendJson<void>(
    'POST',
    '/Auth/register',
    { email: email.trim(), fullName: fullName.trim(), password, role },
    'Kunde inte skapa användaren.',
  )
}
