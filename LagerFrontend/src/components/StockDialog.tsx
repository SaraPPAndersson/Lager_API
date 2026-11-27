import { useEffect, useRef, useState } from 'react'
import type { SubmitEvent } from 'react'
import { ApiError } from '../api-clients/client'
import { receiveDelivery, withdraw } from '../api-clients/stockApi'
import { useAuth } from '../auth/useAuth'
import type { Product } from '../models/product'

export type StockMode = 'withdraw' | 'delivery'

// Resultatet skickas tillbaka till sidan som visar det och hämtar om listan
export interface StockResult {
  message: string
  isError: boolean
}

interface Props {
  mode: StockMode
  product: Product
  onClose: () => void
  onFinished: (result: StockResult) => void
}

// Ruta för att ta ut varor eller ta emot en leverans för en artikel
export default function StockDialog({ mode, product, onClose, onFinished }: Props) {
  const { signOut } = useAuth()
  const dialogRef = useRef<HTMLDialogElement>(null)
  const [quantity, setQuantity] = useState('1')
  const [note, setNote] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const isWithdraw = mode === 'withdraw'

  // Öppnar rutan som en modal (resten av sidan blir otryckbar) när den visas
  useEffect(() => {
    dialogRef.current?.showModal()
  }, [])

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)

    const amount = Number(quantity)
    if (!Number.isInteger(amount) || amount < 1) {
      setError('Antalet måste vara ett heltal på minst 1.')
      return
    }

    setSubmitting(true)
    try {
      if (isWithdraw) {
        await withdraw(product.id, amount, note)
        onFinished({ message: `Tog ut ${amount} st av ${product.name}.`, isError: false })
      } else {
        await receiveDelivery(product.id, amount, note)
        onFinished({ message: `Tog emot ${amount} st av ${product.name}.`, isError: false })
      }
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        void signOut()
        return
      }
      // 409 = någon annan ändrade saldot samtidigt, då stängs rutan och listan hämtas om
      if (err instanceof ApiError && err.status === 409) {
        onFinished({ message: err.message, isError: true })
        return
      }
      setError(err instanceof ApiError ? err.message : 'Något gick fel. Försök igen.')
      setSubmitting(false)
    }
  }

  return (
    <dialog ref={dialogRef} onClose={onClose}>
      <form className="dialog-form" onSubmit={handleSubmit}>
        <h2>{isWithdraw ? 'Ta ut varor' : 'Ta emot leverans'}</h2>
        <p className="muted">
          {product.sku} · {product.name} · I lager: {product.quantity}
        </p>

        <div className="field">
          <label htmlFor="quantity">Antal</label>
          <input
            id="quantity"
            type="number"
            min={1}
            step={1}
            value={quantity}
            onChange={(e) => setQuantity(e.target.value)}
            required
            autoFocus
          />
        </div>

        <div className="field">
          <label htmlFor="note">{isWithdraw ? 'Kommentar (valfri)' : 'Leverantör (valfri)'}</label>
          <input
            id="note"
            type="text"
            maxLength={isWithdraw ? 500 : 200}
            placeholder={isWithdraw ? 'Till exempel Projekt X' : 'Till exempel Bygg AB'}
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
        </div>

        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}

        <div className="dialog-actions">
          <button type="button" className="secondary" onClick={() => dialogRef.current?.close()}>
            Avbryt
          </button>
          <button type="submit" disabled={submitting}>
            {submitting ? 'Sparar...' : isWithdraw ? 'Ta ut' : 'Ta emot'}
          </button>
        </div>
      </form>
    </dialog>
  )
}
