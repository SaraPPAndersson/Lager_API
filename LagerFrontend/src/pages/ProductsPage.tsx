import { useEffect, useState } from 'react'
import { ApiError } from '../api-clients/client'
import { getProducts } from '../api-clients/productApi'
import { useAuth } from '../auth/useAuth'
import HistoryDialog from '../components/HistoryDialog'
import StockDialog from '../components/StockDialog'
import type { StockMode, StockResult } from '../components/StockDialog'
import type { Product } from '../models/product'

export default function ProductsPage() {
  const { signOut } = useAuth()
  const [products, setProducts] = useState<Product[]>([])
  const [search, setSearch] = useState('')
  const [lowStock, setLowStock] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Vilken ruta (ta ut / ta emot) som är öppen, och för vilken artikel
  const [dialog, setDialog] = useState<{ mode: StockMode; product: Product } | null>(null)
  // Artikeln vars historik visas just nu
  const [historyProduct, setHistoryProduct] = useState<Product | null>(null)
  // Meddelande efter en lyckad (eller misslyckad) åtgärd
  const [notice, setNotice] = useState<StockResult | null>(null)
  // Höjs för att hämta om listan efter en ändring
  const [reloadKey, setReloadKey] = useState(0)

  function openDialog(mode: StockMode, product: Product) {
    setNotice(null)
    setDialog({ mode, product })
  }

  function handleFinished(result: StockResult) {
    setDialog(null)
    setNotice(result)
    setReloadKey((key) => key + 1)
  }

  // Hämtar om listan när sökning eller filter ändras. Väntar 300 ms så vi inte anropar API:et för varje tangent.
  useEffect(() => {
    let cancelled = false

    const timer = setTimeout(() => {
      setLoading(true)
      getProducts(search, lowStock)
        .then((data) => {
          if (cancelled) return
          setProducts(data)
          setError(null)
        })
        .catch((err) => {
          if (cancelled) return
          // 401 = inloggningen har gått ut, då skickas användaren till inloggningssidan
          if (err instanceof ApiError && err.status === 401) {
            void signOut()
            return
          }
          setError(err instanceof ApiError ? err.message : 'Något gick fel.')
        })
        .finally(() => {
          if (!cancelled) setLoading(false)
        })
    }, 300)

    // Om sökningen hinner ändras avbryts det gamla svaret så det inte skriver över det nya
    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [search, lowStock, reloadKey, signOut])

  return (
    <section>
      <h2>Artiklar</h2>

      <div className="toolbar">
        <input
          type="search"
          placeholder="Sök på namn eller artikelnummer"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <label className="check">
          <input
            type="checkbox"
            checked={lowStock}
            onChange={(e) => setLowStock(e.target.checked)}
          />
          Bara lågt saldo
        </label>
      </div>

      {notice && (
        <p className={notice.isError ? 'notice notice-error' : 'notice'} role="status">
          {notice.message}
        </p>
      )}

      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}

      {loading && <p className="muted">Laddar...</p>}

      {!loading && !error && products.length === 0 && (
        <p className="muted">Inga artiklar hittades.</p>
      )}

      {products.length > 0 && (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Artikelnr</th>
                <th>Namn</th>
                <th className="num">Saldo</th>
                <th className="num">Minimum</th>
                <th>Plats</th>
                <th>Åtgärder</th>
              </tr>
            </thead>
            <tbody>
              {products.map((p) => (
                <tr key={p.id} className={p.isLowStock ? 'low' : undefined}>
                  <td>{p.sku}</td>
                  <td>
                    {p.name}
                    {p.isLowStock && <span className="badge">Lågt saldo</span>}
                  </td>
                  <td className="num">{p.quantity}</td>
                  <td className="num">{p.minimumStock}</td>
                  <td>{p.location ?? '–'}</td>
                  <td>
                    <div className="row-actions">
                      <button
                        className="small secondary"
                        disabled={p.quantity === 0}
                        title={p.quantity === 0 ? 'Saldot är 0' : undefined}
                        onClick={() => openDialog('withdraw', p)}
                      >
                        Ta ut
                      </button>
                      <button className="small" onClick={() => openDialog('delivery', p)}>
                        Ta emot
                      </button>
                      <button
                        className="small secondary"
                        onClick={() => {
                          setNotice(null)
                          setHistoryProduct(p)
                        }}
                      >
                        Historik
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* key gör att rutan startar om (tomma fält) varje gång den öppnas */}
      {dialog && (
        <StockDialog
          key={`${dialog.mode}-${dialog.product.id}`}
          mode={dialog.mode}
          product={dialog.product}
          onClose={() => setDialog(null)}
          onFinished={handleFinished}
        />
      )}

      {historyProduct && (
        <HistoryDialog
          key={historyProduct.id}
          product={historyProduct}
          onClose={() => setHistoryProduct(null)}
        />
      )}
    </section>
  )
}
