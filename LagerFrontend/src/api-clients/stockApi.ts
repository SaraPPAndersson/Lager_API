import type { Delivery } from '../models/delivery'
import type { Product } from '../models/product'
import { sendJson } from './client'

// Tar ut varor. API:et sparar nytt saldo och historikrad i en transaktion, och svarar 400 om saldot inte räcker.
export function withdraw(productId: number, quantity: number, comment: string): Promise<Product> {
  return sendJson<Product>(
    'POST',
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
  return sendJson<Delivery>(
    'POST',
    '/Deliveries',
    { productId, quantity, supplier: supplier.trim() || null },
    'Kunde inte registrera leveransen.',
  )
}

// Rättar saldot efter inventering (bara Admin). newQuantity är det rätta saldot, och kommentar krävs.
export function adjustStock(
  productId: number,
  newQuantity: number,
  comment: string,
): Promise<Product> {
  return sendJson<Product>(
    'POST',
    `/Products/${productId}/adjust`,
    { newQuantity, comment: comment.trim() },
    'Kunde inte justera saldot.',
  )
}
