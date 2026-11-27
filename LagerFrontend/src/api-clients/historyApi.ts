import type { HistoryEntry } from '../models/historyEntry'
import { ApiError, readError, request } from './client'

// Hämtar en artikels historik, nyast först. from och to är datum (åååå-mm-dd), båda dagarna räknas med.
export async function getHistory(
  productId: number,
  from: string,
  to: string,
): Promise<HistoryEntry[]> {
  const params = new URLSearchParams()
  if (from) params.set('from', from)
  if (to) params.set('to', to)

  const query = params.toString()
  const response = await request(`/Products/${productId}/history${query ? `?${query}` : ''}`)

  if (!response.ok) {
    const message =
      response.status === 401
        ? 'Du har blivit utloggad.'
        : await readError(response, 'Kunde inte hämta historiken.')
    throw new ApiError(response.status, message)
  }
  return (await response.json()) as HistoryEntry[]
}
