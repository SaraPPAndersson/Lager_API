import type { Delivery } from '../models/delivery'
import { ApiError, request } from './client'

// Hämtar alla leveranser (inleveranser), nyast först
export async function getDeliveries(): Promise<Delivery[]> {
  const response = await request('/Deliveries')

  if (!response.ok) {
    const message =
      response.status === 401 ? 'Du har blivit utloggad.' : 'Kunde inte hämta leveranserna.'
    throw new ApiError(response.status, message)
  }
  return (await response.json()) as Delivery[]
}
