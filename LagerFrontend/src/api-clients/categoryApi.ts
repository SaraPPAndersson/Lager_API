import type { Category } from '../models/category'
import { ApiError, request } from './client'

// Hämtar alla kategorier, sorterade på namn
export async function getCategories(): Promise<Category[]> {
  const response = await request('/Categories')

  if (!response.ok) {
    const message =
      response.status === 401 ? 'Du har blivit utloggad.' : 'Kunde inte hämta kategorierna.'
    throw new ApiError(response.status, message)
  }
  return (await response.json()) as Category[]
}
