// Typ av saldoändring, samma värden som StockChangeType i API:et
export type ChangeType = 'Created' | 'Delivery' | 'Withdrawal' | 'Adjustment'

// Samma form som HistoryEntryDto i API:et
export interface HistoryEntry {
  id: number
  changeType: ChangeType
  // Positivt = in, negativt = ut
  quantityChange: number
  // Saldot direkt efter ändringen
  quantityAfter: number
  comment: string | null
  timestamp: string
  userName: string
  deliveryId: number | null
}
