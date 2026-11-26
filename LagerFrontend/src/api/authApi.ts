import type { UserInfo } from '../types/user'

const API_URL = import.meta.env.VITE_API_URL as string

// Fel från API:et, med statuskod och ett meddelande som går att visa för användaren
export class ApiError extends Error {
  status: number
  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

// credentials: 'include' gör att webbläsaren skickar med inloggningskakan till API:et
async function request(path: string, init?: RequestInit): Promise<Response> {
  try {
    return await fetch(`${API_URL}${path}`, { credentials: 'include', ...init })
  } catch {
    throw new ApiError(0, 'Kunde inte nå servern. Är API:et startat?')
  }
}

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
