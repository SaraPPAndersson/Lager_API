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

// Plockar ut ett felmeddelande ur API:ets svar ({ message } eller valideringsfel), annars används reservtexten
export async function readError(response: Response, fallback: string): Promise<string> {
  try {
    const data = (await response.json()) as {
      message?: unknown
      errors?: Record<string, unknown>
    }
    if (typeof data.message === 'string') return data.message
    if (data.errors) {
      const first = Object.values(data.errors).flat()[0]
      if (typeof first === 'string') return first
    }
  } catch {
    // Svaret var inte JSON, då används reservtexten
  }
  return fallback
}

// Delad anropsfunktion. credentials: 'include' gör att webbläsaren skickar med inloggningskakan.
export async function request(path: string, init?: RequestInit): Promise<Response> {
  try {
    return await fetch(`${API_URL}${path}`, { credentials: 'include', ...init })
  } catch {
    throw new ApiError(0, 'Kunde inte nå servern. Är API:et startat?')
  }
}
