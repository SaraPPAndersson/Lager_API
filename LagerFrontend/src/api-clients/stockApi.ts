import type { Delivery } from '../models/delivery'
import type { Product } from '../models/product'
import { ApiError, readError, request } from './client'

// Skickar JSON med POST och kastar ApiError med ett läsbart meddelande om något går fel
async function postJson<T>(path: string, body: unknown, fallback: string): Promise<T> {
  const response = await request(path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })

  if (!response.ok) {
    const message =
      response.status === 401 ? 'Du har blivit utloggad.' : await readError(response, fallback)
    throw new ApiError(response.status, message)
  }
  return (await response.json()) as T
}

// Tar ut varor. API:et sparar nytt saldo och historikrad i en transaktion, och svarar 400 om saldot inte räcker.
export function withdraw(productId: number, quantity: number, comment: string): Promise<Product> {
  return postJson<Product>(
    `/Products/${productId}/withdraw`,
    { quantity, comment: comment.trim() || null },
    'Kunde inte ta ut varorna.',
  )
}

// Tar emot en leverans. Saldot ökar och historik sparas i samma transaktion.
export function receiveDelivery(
  productId: number,
  quantity: number,
  supplier: string,
): Promise<Delivery> {
  return postJson<Delivery>(
    '/Deliveries',
    { productId, quantity, supplier: supplier.trim() || null },
    'Kunde inte registrera leveransen.',
  )
}
