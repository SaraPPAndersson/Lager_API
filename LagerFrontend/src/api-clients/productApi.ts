import type { Product } from '../models/product'
import { ApiError, request, sendJson } from './client'

// Hämtar artiklar. search filtrerar på namn/artikelnummer, lowStock visar bara de under minimisaldo,
// och categoryId visar bara artiklar i den kategorin (null = alla kategorier).
export async function getProducts(
  search: string,
  lowStock: boolean,
  categoryId: number | null,
): Promise<Product[]> {
  const params = new URLSearchParams()
  if (search.trim()) params.set('search', search.trim())
  if (lowStock) params.set('lowStock', 'true')
  if (categoryId !== null) params.set('categoryId', String(categoryId))

  const query = params.toString()
  const response = await request(`/Products${query ? `?${query}` : ''}`)

  if (!response.ok) {
    const message =
      response.status === 401 ? 'Du har blivit utloggad.' : 'Kunde inte hämta artiklarna.'
    throw new ApiError(response.status, message)
  }
  return (await response.json()) as Product[]
}

// Fälten som anges när en artikel skapas (bara Admin)
export interface NewProduct {
  sku: string
  name: string
  description: string
  initialQuantity: number
  minimumStock: number
  location: string
  categoryId: number | null
}

// Skapar en artikel med startsaldo. API:et sparar artikeln och en historikrad i en transaktion.
export function createProduct(data: NewProduct): Promise<Product> {
  return sendJson<Product>(
    'POST',
    '/Products',
    {
      ...data,
      sku: data.sku.trim(),
      name: data.name.trim(),
      description: data.description.trim() || null,
      location: data.location.trim() || null,
    },
    'Kunde inte skapa artikeln.',
  )
}

// Fälten som kan ändras på en befintlig artikel (saldot ändras inte här)
export interface ProductChanges {
  name: string
  description: string
  minimumStock: number
  location: string
  categoryId: number | null
}

// Ändrar en artikel. rowVersion är versionen vi hämtade, och är den gammal svarar API:et 409.
export function updateProduct(
  id: number,
  changes: ProductChanges,
  rowVersion: string,
): Promise<Product> {
  return sendJson<Product>(
    'PUT',
    `/Products/${id}`,
    {
      ...changes,
      name: changes.name.trim(),
      description: changes.description.trim() || null,
      location: changes.location.trim() || null,
      rowVersion,
    },
    'Kunde inte spara ändringarna.',
  )
}
