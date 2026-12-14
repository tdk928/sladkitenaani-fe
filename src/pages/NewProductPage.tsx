import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import { api } from '../api'
import { OCCASIONS } from '../types'
import type { Occasion, Product } from '../types'

const MAX_PHOTOS = 8

type DraftPhoto = {
  key: string
  file: File
  preview: string
}

export function NewProductPage() {
  const navigate = useNavigate()
  const [occasion, setOccasion] = useState<Occasion>('CHRISTMAS')
  const [draft, setDraft] = useState('')
  const [ingredients, setIngredients] = useState<string[]>([])
  const [photos, setPhotos] = useState<DraftPhoto[]>([])
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)

  function addIngredient() {
    const word = draft.trim()
    if (!word) {
      return
    }
    setIngredients((current) => [...current, word])
    setDraft('')
  }

  function addPhotos(files: File[]) {
    if (files.length === 0) {
      return
    }
    setPhotos((current) => {
      const room = MAX_PHOTOS - current.length
      const next = [...current]
      for (const file of files.slice(0, room)) {
        next.push({ key: `${file.name}-${file.size}-${next.length}`, file, preview: URL.createObjectURL(file) })
      }
      return next
    })
  }

  function removePhoto(key: string) {
    setPhotos((current) => {
      const photo = current.find((item) => item.key === key)
      if (photo) {
        URL.revokeObjectURL(photo.preview)
      }
      return current.filter((item) => item.key !== key)
    })
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (ingredients.length === 0) {
      setError('Добави поне едно нещо в състава.')
      return
    }
    const data = new FormData(event.currentTarget)
    const body = new FormData()
    body.set('name', String(data.get('name')))
    body.set('description', String(data.get('description')))
    body.set('price', String(data.get('price')))
    body.set('unitLabel', String(data.get('unitLabel') ?? ''))
    body.set('occasion', occasion)
    for (const ingredient of ingredients) {
      body.append('ingredients', ingredient)
    }
    for (const photo of photos) {
      body.append('photos', photo.file)
    }
    setPending(true)
    setError('')
    try {
      const product = await api<Product>('/api/admin/products', { method: 'POST', body })
      navigate(`/products/${product.id}`)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Продуктът не се записа.')
    } finally {
      setPending(false)
    }
  }

  return (
    <section className="wrap narrow shop">
      <p className="eyebrow">Кухнята</p>
      <h1>Нов продукт</h1>
      <form className="stack" onSubmit={onSubmit}>
        <label>
          Име
          <input name="name" required maxLength={120} placeholder="Маслени курабии" />
        </label>
        <label>
          Описание
          <textarea name="description" required maxLength={500} rows={4} placeholder="Какви са на вкус и как изглеждат" />
        </label>
        <div className="ingredient-editor">
          <label>
            Състав
            <input
              value={draft}
              maxLength={80}
              placeholder="брашно"
              onChange={(event) => setDraft(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter') {
                  event.preventDefault()
                  addIngredient()
                }
              }}
            />
          </label>
          <button type="button" className="solid" onClick={addIngredient}>Добави</button>
          {ingredients.length > 0 && (
            <ul className="ingredient-list">
              {ingredients.map((word, index) => (
                <li key={`${word}-${index}`}>
                  {word}
                  <button type="button" aria-label={`Махни ${word}`} onClick={() => setIngredients((current) => current.filter((_, item) => item !== index))}>×</button>
                </li>
              ))}
            </ul>
          )}
        </div>
        <label>
          Цена в евро
          <input
            name="price"
            type="number"
            required
            min="0.01"
            step="0.01"
            placeholder="8.50"
            onWheel={(event) => event.currentTarget.blur()}
          />
        </label>
        <label>
          Второ описание
          <input name="unitLabel" maxLength={80} placeholder="6 бр. или Кутия 300 г" />
        </label>
        <fieldset className="fares">
          <legend>Повод</legend>
          {OCCASIONS.map((item) => (
            <label key={item.id} className="radio fare">
              <input type="radio" name="occasion" checked={occasion === item.id} onChange={() => setOccasion(item.id)} />
              <span>{item.label}</span>
            </label>
          ))}
        </fieldset>
        <div className="photo-upload">
          <label className="solid file-pick">
            Избери снимки
            <input type="file" accept="image/*" multiple onChange={(event) => {
              const picked = Array.from(event.target.files ?? [])
              event.target.value = ''
              addPhotos(picked)
            }} />
          </label>
          <p className="hint">Без снимка продуктът стои с въпросителна. Можеш да избереш до {MAX_PHOTOS} снимки.</p>
          {photos.length > 0 && (
            <ul className="photo-picks">
              {photos.map((photo, index) => (
                <li key={photo.key}>
                  <img src={photo.preview} alt="" />
                  <button type="button" aria-label={`Махни снимка ${index + 1}`} onClick={() => removePhoto(photo.key)}>×</button>
                </li>
              ))}
            </ul>
          )}
        </div>
        {error && <p className="alert">{error}</p>}
        <button className="solid" type="submit" disabled={pending}>{pending ? 'Записвам…' : 'Запази продукта'}</button>
      </form>
      <p className="hint"><Link to="/admin">Обратно към поръчките</Link></p>
    </section>
  )
}
