import { useEffect, useRef, useState } from 'react'
import { ApiError } from '../api-clients/client'
import { getHistory } from '../api-clients/historyApi'
import { useAuth } from '../auth/useAuth'
import type { ChangeType, HistoryEntry } from '../models/historyEntry'
import type { Product } from '../models/product'
import { formatTimestamp } from '../utils/formatDate'

// Svenska namn för varje typ av ändring
const typeLabels: Record<ChangeType, string> = {
  Created: 'Upplagd',
  Delivery: 'Inleverans',
  Withdrawal: 'Uttag',
  Adjustment: 'Justering',
}

interface Props {
  product: Product
  onClose: () => void
}

// Ruta som visar en artikels historik, med filter på datum (från och till)
export default function HistoryDialog({ product, onClose }: Props) {
  const { signOut } = useAuth()
  const dialogRef = useRef<HTMLDialogElement>(null)
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  // Senaste svaret från API:et, med vilka datum (key) det gällde
  const [result, setResult] = useState<{
    key: string
    entries: HistoryEntry[]
    error: string | null
  } | null>(null)

  // Öppnar rutan som en modal när den visas
  useEffect(() => {
    dialogRef.current?.showModal()
  }, [])

  // Från-datumet får inte vara efter till-datumet (API:et svarar annars 400)
  const invalidRange = from !== '' && to !== '' && from > to

  // Hämtar om historiken när datumen ändras
  const key = `${from}|${to}`
  useEffect(() => {
    if (invalidRange) return

    let cancelled = false
    getHistory(product.id, from, to)
      .then((data) => {
        if (!cancelled) setResult({ key, entries: data, error: null })
      })
      .catch((err) => {
        if (cancelled) return
        if (err instanceof ApiError && err.status === 401) {
          void signOut()
          return
        }
        const message = err instanceof ApiError ? err.message : 'Något gick fel.'
        setResult({ key, entries: [], error: message })
      })

    // Om datumen hinner ändras avbryts det gamla svaret
    return () => {
      cancelled = true
    }
  }, [product.id, from, to, key, invalidRange, signOut])

  // Laddar så länge senaste svaret gäller andra datum än de som är valda
  const loading = !invalidRange && result?.key !== key
  const entries = result?.entries ?? []
  const error = result?.key === key ? result.error : null

  return (
    <dialog ref={dialogRef} className="wide" onClose={onClose}>
      <div className="dialog-form">
        <h2>Historik</h2>
        <p className="muted">
          {product.sku} · {product.name} · I lager: {product.quantity}
        </p>

        <div className="filters">
          <div className="field">
            <label htmlFor="from">Från datum</label>
            <input id="from" type="date" value={from} max={to || undefined} onChange={(e) => setFrom(e.target.value)} />
          </div>
          <div className="field">
            <label htmlFor="to">Till datum</label>
            <input id="to" type="date" value={to} min={from || undefined} onChange={(e) => setTo(e.target.value)} />
          </div>
          <button
            type="button"
            className="secondary"
            disabled={!from && !to}
            onClick={() => {
              setFrom('')
              setTo('')
            }}
          >
            Rensa datum
          </button>
        </div>
        <p className="muted small-text">Båda dagarna räknas med. Dagarna räknas i UTC.</p>

        {invalidRange && (
          <p className="error" role="alert">
            Från-datum får inte vara efter till-datum.
          </p>
        )}

        {error && !invalidRange && (
          <p className="error" role="alert">
            {error}
          </p>
        )}

        {loading && !invalidRange && <p className="muted">Laddar...</p>}

        {!loading && !error && !invalidRange && entries.length === 0 && (
          <p className="muted">Ingen historik hittades för valda datum.</p>
        )}

        {!invalidRange && entries.length > 0 && (
          <div className="table-wrap scroll">
            <table>
              <thead>
                <tr>
                  <th>Datum</th>
                  <th>Typ</th>
                  <th className="num">Ändring</th>
                  <th className="num">Saldo efter</th>
                  <th>Kommentar</th>
                  <th>Av</th>
                </tr>
              </thead>
              <tbody>
                {entries.map((e) => (
                  <tr key={e.id}>
                    <td>{formatTimestamp(e.timestamp)}</td>
                    <td>{typeLabels[e.changeType] ?? e.changeType}</td>
                    <td className={e.quantityChange >= 0 ? 'num plus' : 'num minus'}>
                      {e.quantityChange > 0 ? `+${e.quantityChange}` : e.quantityChange}
                    </td>
                    <td className="num">{e.quantityAfter}</td>
                    <td>{e.comment ?? '–'}</td>
                    <td>{e.userName}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="dialog-actions">
          <button type="button" onClick={() => dialogRef.current?.close()}>
            Stäng
          </button>
        </div>
      </div>
    </dialog>
  )
}
