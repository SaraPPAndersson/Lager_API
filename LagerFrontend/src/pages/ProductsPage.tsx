import { useEffect, useState } from 'react'
import { ApiError } from '../api-clients/client'
import { getProducts } from '../api-clients/productApi'
import { useAuth } from '../auth/useAuth'
import type { Product } from '../models/product'

export default function ProductsPage() {
  const { signOut } = useAuth()
  const [products, setProducts] = useState<Product[]>([])
  const [search, setSearch] = useState('')
  const [lowStock, setLowStock] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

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
  }, [search, lowStock, signOut])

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
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}
