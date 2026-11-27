// Samma form som ProductDto i API:et
export interface Product {
  id: number
  sku: string
  name: string
  description: string | null
  quantity: number
  minimumStock: number
  location: string | null
  // Kategori (null om artikeln saknar kategori)
  categoryId: number | null
  categoryName: string | null
  createdAt: string
  // True när saldot är under minimisaldot
  isLowStock: boolean
  // Versionsstämpel (base64) som skickas tillbaka vid ändring
  rowVersion: string
}
