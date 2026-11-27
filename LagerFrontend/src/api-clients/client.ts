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
      // errors kan vara en lista (till exempel lösenordsregler) eller ett objekt med listor (valideringsfel)
      const messages = Object.values(data.errors)
        .flat()
        .filter((m): m is string => typeof m === 'string')
      if (messages.length > 0) return messages.join(' ')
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

// Skickar JSON med POST eller PUT. Kastar ApiError med ett läsbart meddelande om något går fel.
// Svaret kan vara tomt (till exempel 201 utan innehåll), då returneras undefined.
export async function sendJson<T>(
  method: 'POST' | 'PUT',
  path: string,
  body: unknown,
  fallback: string,
): Promise<T> {
  const response = await request(path, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })

  if (!response.ok) {
    const message =
      response.status === 401
        ? 'Du har blivit utloggad.'
        : response.status === 403
          ? 'Du har inte behörighet till det här.'
          : await readError(response, fallback)
    throw new ApiError(response.status, message)
  }

  const text = await response.text()
  return (text ? JSON.parse(text) : undefined) as T
}
