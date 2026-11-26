import type { Product } from '../models/product'
import { ApiError, request } from './client'

// Hämtar artiklar. search filtrerar på namn/artikelnummer, lowStock visar bara de under minimisaldo.
export async function getProducts(search: string, lowStock: boolean): Promise<Product[]> {
  const params = new URLSearchParams()
  if (search.trim()) params.set('search', search.trim())
  if (lowStock) params.set('lowStock', 'true')

  const query = params.toString()
  const response = await request(`/Products${query ? `?${query}` : ''}`)

  if (!response.ok) {
    const message =
      response.status === 401 ? 'Du har blivit utloggad.' : 'Kunde inte hämta artiklarna.'
    throw new ApiError(response.status, message)
  }
  return (await response.json()) as Product[]
}
