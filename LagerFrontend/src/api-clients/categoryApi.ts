import type { Category } from '../models/category'
import { ApiError, request, sendJson } from './client'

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

// Skapar en ny kategori (bara Admin). API:et svarar 409 om namnet redan finns.
export function createCategory(name: string): Promise<Category> {
  return sendJson<Category>('POST', '/Categories', { name: name.trim() }, 'Kunde inte skapa kategorin.')
}
