import { useEffect, useRef, useState } from 'react'
import type { SubmitEvent } from 'react'
import { createCategory } from '../api-clients/categoryApi'
import { ApiError } from '../api-clients/client'
import { createProduct, updateProduct } from '../api-clients/productApi'
import { useAuth } from '../auth/useAuth'
import type { ActionResult } from '../models/actionResult'
import type { Category } from '../models/category'
import type { Product } from '../models/product'

interface Props {
  // create = ny artikel, edit = ändra en befintlig (product krävs då)
  mode: 'create' | 'edit'
  product?: Product
  // Kategorierna man kan välja bland
  categories: Category[]
  // Anropas när Admin har skapat en ny kategori, så att sidan kan lägga till den i alla rullistor direkt
  onCategoryCreated: (category: Category) => void
  onClose: () => void
  onFinished: (result: ActionResult) => void
}

// Särskilt värde i rullistan som betyder "skapa en ny kategori"
const NEW_CATEGORY = '__new__'

// Ruta för att skapa eller ändra en artikel (bara Admin)
export default function ProductFormDialog({
  mode,
  product,
  categories,
  onCategoryCreated,
  onClose,
  onFinished,
}: Props) {
  const { signOut } = useAuth()
  const dialogRef = useRef<HTMLDialogElement>(null)
  const isEdit = mode === 'edit'

  // Vid ändring fylls fälten i från artikeln
  const [sku, setSku] = useState('')
  const [name, setName] = useState(product?.name ?? '')
  const [description, setDescription] = useState(product?.description ?? '')
  const [initialQuantity, setInitialQuantity] = useState('0')
  const [minimumStock, setMinimumStock] = useState(String(product?.minimumStock ?? 0))
  const [location, setLocation] = useState(product?.location ?? '')
  // Vald kategori som text i rullistan ('' = ingen kategori)
  const [categoryId, setCategoryId] = useState(product?.categoryId != null ? String(product.categoryId) : '')
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  // Skapa ny kategori direkt i formuläret
  const [addingCategory, setAddingCategory] = useState(false)
  const [newCategoryName, setNewCategoryName] = useState('')
  const [categoryError, setCategoryError] = useState<string | null>(null)
  const [categoryBusy, setCategoryBusy] = useState(false)

  // Öppnar rutan som en modal när den visas
  useEffect(() => {
    dialogRef.current?.showModal()
  }, [])

  // Skapar kategorin, lägger till den i rullistorna direkt och väljer den för artikeln
  async function handleAddCategory() {
    setCategoryError(null)
    if (!newCategoryName.trim()) {
      setCategoryError('Skriv ett namn på kategorin.')
      return
    }

    setCategoryBusy(true)
    try {
      const created = await createCategory(newCategoryName)
      onCategoryCreated(created)
      setCategoryId(String(created.id))
      setAddingCategory(false)
      setNewCategoryName('')
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        void signOut()
        return
      }
      // Till exempel 409 om kategorin redan finns
      setCategoryError(err instanceof ApiError ? err.message : 'Något gick fel. Försök igen.')
    } finally {
      setCategoryBusy(false)
    }
  }

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)

    const minimum = Number(minimumStock)
    const start = Number(initialQuantity)
    if (!Number.isInteger(minimum) || minimum < 0) {
      setError('Minimisaldo måste vara ett heltal på minst 0.')
      return
    }
    if (!isEdit && (!Number.isInteger(start) || start < 0)) {
      setError('Startsaldo måste vara ett heltal på minst 0.')
      return
    }

    // Tom text = ingen kategori
    const category = categoryId === '' ? null : Number(categoryId)

    setSubmitting(true)
    try {
      if (isEdit && product) {
        // rowVersion visar vilken version vi hämtade, så API:et kan upptäcka om någon annan hunnit ändra
        await updateProduct(
          product.id,
          { name, description, minimumStock: minimum, location, categoryId: category },
          product.rowVersion,
        )
        onFinished({ message: `Sparade ändringarna för ${product.name}.`, isError: false })
      } else {
        const created = await createProduct({
          sku,
          name,
          description,
          initialQuantity: start,
          minimumStock: minimum,
          location,
          categoryId: category,
        })
        onFinished({ message: `Artikeln ${created.sku} skapades.`, isError: false })
      }
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        void signOut()
        return
      }
      // 409 vid ändring = någon annan hann ändra artikeln, då stängs rutan och listan hämtas om
      if (isEdit && err instanceof ApiError && err.status === 409) {
        onFinished({ message: err.message, isError: true })
        return
      }
      // 409 vid skapande = artikelnumret finns redan, då stannar rutan öppen med felet
      setError(err instanceof ApiError ? err.message : 'Något gick fel. Försök igen.')
      setSubmitting(false)
    }
  }

  return (
    <dialog ref={dialogRef} onClose={onClose}>
      <form className="dialog-form" onSubmit={handleSubmit}>
        <h2>{isEdit ? 'Ändra artikel' : 'Ny artikel'}</h2>
        {isEdit && product && (
          <p className="muted">
            {product.sku} · Saldot ändras inte här, använd Justera, Ta ut eller Ta emot.
          </p>
        )}

        {!isEdit && (
          <div className="field">
            <label htmlFor="sku">Artikelnummer</label>
            <input
              id="sku"
              type="text"
              maxLength={50}
              placeholder="Till exempel SKR-009"
              value={sku}
              onChange={(e) => setSku(e.target.value)}
              required
              autoFocus
            />
          </div>
        )}

        <div className="field">
          <label htmlFor="name">Namn</label>
          <input
            id="name"
            type="text"
            maxLength={200}
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            autoFocus={isEdit}
          />
        </div>

        <div className="field">
          <label htmlFor="description">Beskrivning (valfri)</label>
          <textarea
            id="description"
            rows={2}
            maxLength={1000}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </div>

        {!isEdit && (
          <div className="field">
            <label htmlFor="initialQuantity">Startsaldo</label>
            <input
              id="initialQuantity"
              type="number"
              min={0}
              step={1}
              value={initialQuantity}
              onChange={(e) => setInitialQuantity(e.target.value)}
              required
            />
          </div>
        )}

        <div className="field">
          <label htmlFor="minimumStock">Minimisaldo</label>
          <input
            id="minimumStock"
            type="number"
            min={0}
            step={1}
            value={minimumStock}
            onChange={(e) => setMinimumStock(e.target.value)}
            required
          />
        </div>

        <div className="field">
          <label htmlFor="location">Plats (valfri)</label>
          <input
            id="location"
            type="text"
            maxLength={50}
            placeholder="Till exempel Hylla A1"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
          />
        </div>

        <div className="field">
          <label htmlFor="category">Kategori (valfri)</label>
          <select
            id="category"
            value={addingCategory ? NEW_CATEGORY : categoryId}
            onChange={(e) => {
              setCategoryError(null)
              if (e.target.value === NEW_CATEGORY) {
                setAddingCategory(true)
              } else {
                setAddingCategory(false)
                setCategoryId(e.target.value)
              }
            }}
          >
            <option value="">Ingen kategori</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
            <option value={NEW_CATEGORY}>+ Ny kategori…</option>
          </select>

          {addingCategory && (
            <div className="inline-add">
              <input
                type="text"
                aria-label="Namn på ny kategori"
                placeholder="Namn på ny kategori"
                maxLength={100}
                value={newCategoryName}
                onChange={(e) => setNewCategoryName(e.target.value)}
                // Enter lägger till kategorin i stället för att spara hela artikeln
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault()
                    void handleAddCategory()
                  }
                }}
                autoFocus
              />
              <button type="button" onClick={() => void handleAddCategory()} disabled={categoryBusy}>
                {categoryBusy ? 'Lägger till...' : 'Lägg till'}
              </button>
              <button
                type="button"
                className="secondary"
                onClick={() => {
                  setAddingCategory(false)
                  setNewCategoryName('')
                  setCategoryError(null)
                }}
              >
                Avbryt
              </button>
            </div>
          )}

          {categoryError && (
            <p className="error" role="alert">
              {categoryError}
            </p>
          )}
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
            {submitting ? 'Sparar...' : isEdit ? 'Spara' : 'Skapa'}
          </button>
        </div>
      </form>
    </dialog>
  )
}
