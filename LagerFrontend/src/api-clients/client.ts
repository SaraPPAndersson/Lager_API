// Tom sträng = samma adress som sidan (i utveckling går det via Vites proxy)
const API_URL = (import.meta.env.VITE_API_URL as string | undefined) ?? ''

// Fel från API:et, med statuskod och ett meddelande som går att visa för användaren
export class ApiError extends Error {
  status: number
  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

// Delad anropsfunktion. credentials: 'include' gör att webbläsaren skickar med inloggningskakan.
export async function request(path: string, init?: RequestInit): Promise<Response> {
  try {
    return await fetch(`${API_URL}${path}`, { credentials: 'include', ...init })
  } catch {
    throw new ApiError(0, 'Kunde inte nå servern. Är API:et startat?')
  }
}
