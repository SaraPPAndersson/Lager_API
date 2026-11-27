// Samma form som DeliveryDto i API:et
export interface Delivery {
  id: number
  productId: number
  productSku: string
  productName: string
  quantity: number
  supplier: string | null
  deliveredAt: string
  receivedBy: string
}
