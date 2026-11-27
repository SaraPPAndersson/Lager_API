import { useEffect, useRef, useState } from 'react'
import type { SubmitEvent } from 'react'
import { ApiError } from '../api-clients/client'
import { adjustStock, receiveDelivery, withdraw } from '../api-clients/stockApi'
import { useAuth } from '../auth/useAuth'
import type { ActionResult } from '../models/actionResult'
import type { Product } from '../models/product'

// withdraw = ta ut, delivery = ta emot leverans, adjust = rätta saldot (bara Admin)
export type StockMode = 'withdraw' | 'delivery' | 'adjust'

interface Props {
  mode: StockMode
  product: Product
  onClose: () => void
  onFinished: (result: ActionResult) => void
}

// Texter som skiljer sig mellan de tre lägena
const texts = {
  withdraw: {
    title: 'Ta ut varor',
    quantityLabel: 'Antal',
    noteLabel: 'Kommentar (valfri)',
    notePlaceholder: 'Till exempel Projekt X',
    submit: 'Ta ut',
  },
  delivery: {
    title: 'Ta emot leverans',
    quantityLabel: 'Antal',
    noteLabel: 'Leverantör (valfri)',
    notePlaceholder: 'Till exempel Bygg AB',
    submit: 'Ta emot',
  },
  adjust: {
    title: 'Justera saldo',
    quantityLabel: 'Rätt saldo',
    noteLabel: 'Kommentar (krävs)',
    notePlaceholder: 'Till exempel Inventering',
    submit: 'Justera',
  },
} as const

// Ruta för att ta ut varor, ta emot en leverans eller justera saldot för en artikel
export default function StockDialog({ mode, product, onClose, onFinished }: Props) {
  const { signOut } = useAuth()
  const dialogRef = useRef<HTMLDialogElement>(null)
  // Vid justering börjar fältet på nuvarande saldo, annars på 1
  const [quantity, setQuantity] = useState(mode === 'adjust' ? String(product.quantity) : '1')
  const [note, setNote] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const t = texts[mode]
  const minimum = mode === 'adjust' ? 0 : 1

  // Öppnar rutan som en modal (resten av sidan blir otryckbar) när den visas
  useEffect(() => {
    dialogRef.current?.showModal()
  }, [])

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)

    const amount = Number(quantity)
    if (!Number.isInteger(amount) || amount < minimum) {
      setError(`Antalet måste vara ett heltal på minst ${minimum}.`)
      return
    }
    if (mode === 'adjust') {
      if (amount === product.quantity) {
        setError(`Saldot är redan ${product.quantity}. Inget att justera.`)
        return
      }
      if (!note.trim()) {
        setError('Du måste skriva en kommentar som förklarar varför saldot justeras.')
        return
      }
    }

    setSubmitting(true)
    try {
      if (mode === 'withdraw') {
        await withdraw(product.id, amount, note)
        onFinished({ message: `Tog ut ${amount} st av ${product.name}.`, isError: false })
      } else if (mode === 'delivery') {
        await receiveDelivery(product.id, amount, note)
        onFinished({ message: `Tog emot ${amount} st av ${product.name}.`, isError: false })
      } else {
        await adjustStock(product.id, amount, note)
        onFinished({
          message: `Justerade saldot för ${product.name} till ${amount} st.`,
          isError: false,
        })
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
        <h2>{t.title}</h2>
        <p className="muted">
          {product.sku} · {product.name} · I lager: {product.quantity}
        </p>

        <div className="field">
          <label htmlFor="quantity">{t.quantityLabel}</label>
          <input
            id="quantity"
            type="number"
            min={minimum}
            step={1}
            value={quantity}
            onChange={(e) => setQuantity(e.target.value)}
            required
            autoFocus
          />
        </div>

        <div className="field">
          <label htmlFor="note">{t.noteLabel}</label>
          <input
            id="note"
            type="text"
            maxLength={mode === 'delivery' ? 200 : 500}
            placeholder={t.notePlaceholder}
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
            {submitting ? 'Sparar...' : t.submit}
          </button>
        </div>
      </form>
    </dialog>
  )
}
