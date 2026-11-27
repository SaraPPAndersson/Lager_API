import { useEffect, useState } from 'react'
import { getCategories } from '../api-clients/categoryApi'
import { ApiError } from '../api-clients/client'
import { getDeliveries } from '../api-clients/deliveryApi'
import { getProducts } from '../api-clients/productApi'
import { useAuth } from '../auth/useAuth'
import HistoryDialog from '../components/HistoryDialog'
import ProductFormDialog from '../components/ProductFormDialog'
import RegisterStockCard from '../components/RegisterStockCard'
import StatCard from '../components/StatCard'
import StockDialog from '../components/StockDialog'
import type { ActionResult } from '../models/actionResult'
import type { Category } from '../models/category'
import type { Product } from '../models/product'
import { isToday } from '../utils/formatDate'

export default function ProductsPage() {
  const { user, signOut } = useAuth()
  // Bara Admin ser knapparna för att skapa/ändra artiklar och justera saldo
  const isAdmin = user?.roles.includes('Admin') ?? false

  // Artiklarna i tabellen (efter sök och filter) och alla artiklar (till statistiken och leveranskortet)
  const [products, setProducts] = useState<Product[]>([])
  const [allProducts, setAllProducts] = useState<Product[]>([])
  // Antal inleveranser idag (null = kunde inte hämtas, då visas inget kort)
  const [deliveriesToday, setDeliveriesToday] = useState<number | null>(null)
  const [search, setSearch] = useState('')
  const [lowStock, setLowStock] = useState(false)
  // Vald kategori i filtret som text ('' = alla kategorier)
  const [categoryFilter, setCategoryFilter] = useState('')
  const [categories, setCategories] = useState<Category[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Vilken ruta som är öppen: justera saldo, artikelformulär eller historik
  const [adjustProduct, setAdjustProduct] = useState<Product | null>(null)
  const [productForm, setProductForm] = useState<{ mode: 'create' | 'edit'; product?: Product } | null>(null)
  const [historyProduct, setHistoryProduct] = useState<Product | null>(null)
  // Meddelande efter en lyckad (eller misslyckad) åtgärd
  const [notice, setNotice] = useState<ActionResult | null>(null)
  // Höjs för att hämta om listorna efter en ändring
  const [reloadKey, setReloadKey] = useState(0)

  function openProductForm(mode: 'create' | 'edit', product?: Product) {
    setNotice(null)
    setProductForm({ mode, product })
  }

  // Efter en åtgärd i en ruta: stäng rutorna, visa meddelandet och hämta om listorna
  function handleFinished(result: ActionResult) {
    setAdjustProduct(null)
    setProductForm(null)
    setNotice(result)
    setReloadKey((key) => key + 1)
  }

  // En ny kategori läggs till i listan direkt (sorterad på namn), så att den syns i både filtret och formuläret
  function handleCategoryCreated(category: Category) {
    setCategories((current) =>
      [...current, category].sort((a, b) => a.name.localeCompare(b.name, 'sv')),
    )
  }

  // Hämtar kategorierna en gång när sidan visas (till filtret och artikelformuläret).
  // Misslyckas det visas bara inget kategorifilter, resten av sidan fungerar ändå.
  useEffect(() => {
    getCategories()
      .then(setCategories)
      .catch(() => setCategories([]))
  }, [])

  // Hämtar alla artiklar och leveranser till statistikkorten och leveranskortet, och efter varje ändring
  useEffect(() => {
    getProducts('', false, null)
      .then(setAllProducts)
      .catch(() => setAllProducts([]))
    getDeliveries()
      .then((deliveries) => setDeliveriesToday(deliveries.filter((d) => isToday(d.deliveredAt)).length))
      .catch(() => setDeliveriesToday(null))
  }, [reloadKey])

  // Hämtar om tabellen när sökning eller filter ändras. Väntar 300 ms så vi inte anropar API:et för varje tangent.
  useEffect(() => {
    let cancelled = false

    const timer = setTimeout(() => {
      setLoading(true)
      getProducts(search, lowStock, categoryFilter === '' ? null : Number(categoryFilter))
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
  }, [search, lowStock, categoryFilter, reloadKey, signOut])

  const lowCount = allProducts.filter((p) => p.isLowStock).length

  return (
    <>
      <div className="page-title">
        <h1>Artiklar</h1>
        {isAdmin && <button onClick={() => openProductForm('create')}>+ Ny artikel</button>}
      </div>

      <div className="stats">
        <StatCard label="Artiklar totalt" value={allProducts.length} />
        <StatCard label="Lågt saldo" value={lowCount} warn />
        {deliveriesToday !== null && <StatCard label="Inleveranser idag" value={deliveriesToday} />}
      </div>

      {notice && (
        <p className={notice.isError ? 'notice notice-error' : 'notice'} role="status">
          {notice.message}
        </p>
      )}

      <section className="panel">
        <div className="filters-bar">
          <label className="grow">
            Sök artikelnummer eller namn
            <input
              type="search"
              placeholder="t.ex. SKR-001"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </label>
          {categories.length > 0 && (
            <label className="shrink">
              Kategori
              <select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)}>
                <option value="">Alla kategorier</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </label>
          )}
          <label className="check">
            <input
              type="checkbox"
              checked={lowStock}
              onChange={(e) => setLowStock(e.target.checked)}
            />
            Visa bara lågt saldo
          </label>
        </div>

        {error && (
          <p className="alert panel-msg" role="alert">
            {error}
          </p>
        )}

        {loading && <p className="muted panel-msg">Laddar...</p>}

        {!loading && !error && products.length === 0 && (
          <p className="muted panel-msg">Inga artiklar hittades.</p>
        )}

        {products.length > 0 && (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Artikelnr</th>
                  <th>Namn</th>
                  <th>Kategori</th>
                  <th>Lagerplats</th>
                  <th className="num">Saldo</th>
                  <th className="num">Åtgärd</th>
                </tr>
              </thead>
              <tbody>
                {products.map((p) => (
                  <tr key={p.id}>
                    <td className="mono">{p.sku}</td>
                    <td className="strong">{p.name}</td>
                    <td className="muted-cell">{p.categoryName ?? '–'}</td>
                    <td className="muted-cell">{p.location ?? '–'}</td>
                    <td className="num">
                      {p.isLowStock && <span className="badge">Lågt</span>}
                      <strong>{p.quantity}</strong>
                    </td>
                    <td className="num">
                      <div className="row-links">
                        <button
                          className="link-btn"
                          onClick={() => {
                            setNotice(null)
                            setHistoryProduct(p)
                          }}
                        >
                          Visa historik
                        </button>
                        {isAdmin && (
                          <>
                            <button
                              className="link-btn"
                              onClick={() => {
                                setNotice(null)
                                setAdjustProduct(p)
                              }}
                            >
                              Justera
                            </button>
                            <button
                              className="link-btn"
                              onClick={() => openProductForm('edit', p)}
                            >
                              Ändra
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <div className="bottom-row">
        <RegisterStockCard products={allProducts} onChanged={() => setReloadKey((key) => key + 1)} />
      </div>

      {/* key gör att rutan startar om (tomma fält) varje gång den öppnas */}
      {adjustProduct && (
        <StockDialog
          key={adjustProduct.id}
          mode="adjust"
          product={adjustProduct}
          onClose={() => setAdjustProduct(null)}
          onFinished={handleFinished}
        />
      )}

      {productForm && (
        <ProductFormDialog
          key={`${productForm.mode}-${productForm.product?.id ?? 'ny'}`}
          mode={productForm.mode}
          product={productForm.product}
          categories={categories}
          onCategoryCreated={handleCategoryCreated}
          onClose={() => setProductForm(null)}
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
    </>
  )
}
