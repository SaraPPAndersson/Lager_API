import { useState } from 'react'
import type { SubmitEvent } from 'react'
import { ApiError } from '../api-clients/client'
import { receiveDelivery, withdraw } from '../api-clients/stockApi'
import { useAuth } from '../auth/useAuth'
import type { ActionResult } from '../models/actionResult'
import type { Product } from '../models/product'

interface Props {
  // Alla artiklar man kan välja bland
  products: Product[]
  // Anropas efter en sparad (eller misslyckad) registrering, så att sidan hämtar om saldona
  onChanged: () => void
}

type Kind = 'delivery' | 'withdraw'

// Kortet "Registrera leverans": inleverans (saldot ökar) eller utleverans (saldot minskar)
export default function RegisterStockCard({ products, onChanged }: Props) {
  const { signOut } = useAuth()
  const [kind, setKind] = useState<Kind>('delivery')
  const [productId, setProductId] = useState('')
  const [quantity, setQuantity] = useState('1')
  const [note, setNote] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [result, setResult] = useState<ActionResult | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const isDelivery = kind === 'delivery'

  // Första artikeln är vald tills man väljer en annan
  const selectedId = productId || String(products[0]?.id ?? '')
  const selected = products.find((p) => String(p.id) === selectedId)

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)
    setResult(null)

    if (!selected) {
      setError('Välj en artikel.')
      return
    }
    const amount = Number(quantity)
    if (!Number.isInteger(amount) || amount < 1) {
      setError('Antalet måste vara ett heltal på minst 1.')
      return
    }

    setSubmitting(true)
    try {
      // API:et sparar nytt saldo och historikrad i en transaktion, eller ingenting (rollback)
      if (isDelivery) {
        await receiveDelivery(selected.id, amount, note)
        setResult({ message: `Tog emot ${amount} st av ${selected.name}.`, isError: false })
      } else {
        await withdraw(selected.id, amount, note)
        setResult({ message: `Tog ut ${amount} st av ${selected.name}.`, isError: false })
      }
      setQuantity('1')
      setNote('')
      onChanged()
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        void signOut()
        return
      }
      // 409 = någon annan ändrade saldot samtidigt, då hämtas listan om så att du ser det nya saldot
      if (err instanceof ApiError && err.status === 409) {
        setResult({ message: err.message, isError: true })
        onChanged()
      } else {
        setError(err instanceof ApiError ? err.message : 'Något gick fel. Försök igen.')
      }
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <section className="panel pad register">
      <form className="stack" onSubmit={handleSubmit}>
        <h2>Registrera leverans</h2>

        <fieldset className="radio-group">
          <legend>Typ</legend>
          <label className="check">
            <input
              type="radio"
              name="kind"
              checked={isDelivery}
              onChange={() => setKind('delivery')}
            />
            Inleverans
          </label>
          <label className="check">
            <input
              type="radio"
              name="kind"
              checked={!isDelivery}
              onChange={() => setKind('withdraw')}
            />
            Utleverans
          </label>
        </fieldset>

        <label>
          Artikel
          <select value={selectedId} onChange={(e) => setProductId(e.target.value)}>
            {products.map((p) => (
              <option key={p.id} value={p.id}>
                {p.sku} · {p.name}
              </option>
            ))}
          </select>
        </label>
        {selected && <p className="hint">I lager: {selected.quantity} st</p>}

        <label>
          Antal
          <input
            type="number"
            min={1}
            step={1}
            value={quantity}
            onChange={(e) => setQuantity(e.target.value)}
            required
          />
        </label>

        <label>
          {isDelivery ? 'Leverantör (valfri)' : 'Kommentar (valfri)'}
          <input
            type="text"
            maxLength={isDelivery ? 200 : 500}
            placeholder={isDelivery ? 't.ex. Bygg AB' : 't.ex. order 5521'}
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
        </label>

        {error && (
          <div className="alert" role="alert">
            {error}
          </div>
        )}

        {result && (
          <p className={result.isError ? 'notice notice-error' : 'notice'} role="status">
            {result.message}
          </p>
        )}

        <button type="submit" disabled={submitting || products.length === 0}>
          {submitting ? 'Sparar...' : 'Spara leverans'}
        </button>
        <p className="hint">
          Leverans, saldo och historik sparas i en transaktion. Går något fel ändras ingenting.
        </p>
      </form>
    </section>
  )
}
