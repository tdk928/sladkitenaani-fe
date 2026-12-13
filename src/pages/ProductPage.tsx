import { useEffect, useRef, useState } from 'react'
import type { FormEvent, ReactNode } from 'react'
import { Link, useParams } from 'react-router'
import { api } from '../api'
import { useAuth } from '../auth'
import { ProductActions } from '../components/ProductCard'
import { OCCASIONS, euro, ingredientWords } from '../types'
import type { Product } from '../types'

const MAX_PHOTOS = 8
const PLACEHOLDER = '/api/media/default.svg'

type PhotoShape = 'wide' | 'tall'

function photosOf(product: Product) {
  return product.images?.length ? product.images : [product.imageUrl]
}

function realPhotos(urls: string[]) {
  return urls.filter((url) => url !== PLACEHOLDER)
}

type DraftPhoto = {
  key: string
  file: File
  preview: string
}

function PhotoReel({ images, onShape }: { images: string[]; onShape: (shape: PhotoShape) => void }) {
  const [index, setIndex] = useState(0)
  const start = useRef<number | null>(null)
  const many = images.length > 1
  const current = images[Math.min(index, images.length - 1)]

  function move(step: number) {
    setIndex((value) => (value + step + images.length) % images.length)
  }

  return (
    <div
      className="photo-slot"
      onPointerDown={(event) => { start.current = event.clientX }}
      onPointerUp={(event) => {
        if (start.current === null || !many) {
          return
        }
        const delta = event.clientX - start.current
        if (delta > 40) {
          move(-1)
        } else if (delta < -40) {
          move(1)
        }
        start.current = null
      }}
    >
      <div className="photo-frame">
        <img src={current} alt="" onLoad={(event) => onShape(event.currentTarget.naturalWidth > event.currentTarget.naturalHeight ? 'wide' : 'tall')} />
        {many && (
          <>
            <button type="button" className="photo-nav prev" aria-label="Предишна снимка" onPointerDown={(event) => event.stopPropagation()} onClick={() => move(-1)}>‹</button>
            <button type="button" className="photo-nav next" aria-label="Следваща снимка" onPointerDown={(event) => event.stopPropagation()} onClick={() => move(1)}>›</button>
            <div className="photo-dots">
              {images.map((src, item) => (
                <button key={`${src}-${item}`} type="button" className={item === index ? 'on' : ''} aria-label={`Снимка ${item + 1}`} onPointerDown={(event) => event.stopPropagation()} onClick={() => setIndex(item)} />
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  )
}

function draftImages(keep: string[], added: DraftPhoto[]) {
  const urls = [...keep, ...added.map((photo) => photo.preview)]
  return urls.length > 0 ? urls : [PLACEHOLDER]
}

function PhotoDesk({ product, onSaved, onDraft }: { product: Product; onSaved: (next: Product) => void; onDraft: (images: string[]) => void }) {
  const saved = realPhotos(photosOf(product))
  const [keep, setKeep] = useState(saved)
  const [added, setAdded] = useState<DraftPhoto[]>([])
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)
  const savedKey = saved.join('|')

  useEffect(() => {
    setKeep(saved)
    setAdded((current) => {
      for (const photo of current) {
        URL.revokeObjectURL(photo.preview)
      }
      return []
    })
    setError('')
  }, [product.id, savedKey])

  useEffect(() => {
    onDraft(draftImages(keep, added))
  }, [keep, added, onDraft])

  function addPhotos(files: File[]) {
    if (files.length === 0) {
      return
    }
    const room = MAX_PHOTOS - keep.length - added.length
    if (room <= 0) {
      setError('Най-много 8 снимки.')
      return
    }
    if (files.length > room) {
      setError('Най-много 8 снимки.')
    }
    setAdded((current) => [
      ...current,
      ...files.slice(0, room).map((file, index) => ({
        key: `${file.name}-${file.size}-${current.length + index}`,
        file,
        preview: URL.createObjectURL(file),
      })),
    ])
  }

  function onPick(event: FormEvent<HTMLInputElement>) {
    const picked = Array.from(event.currentTarget.files ?? [])
    event.currentTarget.value = ''
    setError('')
    addPhotos(picked)
  }

  function removeAdded(key: string) {
    setAdded((current) => {
      const photo = current.find((item) => item.key === key)
      if (photo) {
        URL.revokeObjectURL(photo.preview)
      }
      return current.filter((item) => item.key !== key)
    })
  }

  const dirty = added.length > 0 || keep.join('|') !== savedKey

  async function save() {
    const body = new FormData()
    for (const url of keep) {
      body.append('keep', url)
    }
    for (const photo of added) {
      body.append('photos', photo.file)
    }
    setPending(true)
    setError('')
    try {
      const next = await api<Product>(`/api/admin/products/${product.id}/photos`, { method: 'PATCH', body })
      onSaved(next)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Снимките не се записаха.')
    } finally {
      setPending(false)
    }
  }

  return (
    <div className="photo-desk">
      <p className="hint">Махни снимка с ×. Ако не остане нито една, стои въпросителната.</p>
      {(keep.length > 0 || added.length > 0) && (
        <ul className="photo-picks">
          {keep.map((url, index) => (
            <li key={url}>
              <img src={url} alt="" />
              <button type="button" aria-label={`Махни снимка ${index + 1}`} onClick={() => setKeep((current) => current.filter((item) => item !== url))}>×</button>
            </li>
          ))}
          {added.map((photo, index) => (
            <li key={photo.key}>
              <img src={photo.preview} alt="" />
              <button type="button" aria-label={`Махни новата снимка ${index + 1}`} onClick={() => removeAdded(photo.key)}>×</button>
            </li>
          ))}
        </ul>
      )}
      <div className="photo-desk-actions">
        <label className="chip file-pick">
          Добави снимки
          <input type="file" accept="image/*" multiple onChange={onPick} />
        </label>
        {dirty && (
          <button type="button" className="solid" disabled={pending} onClick={() => void save()}>
            {pending ? 'Записвам…' : 'Запази снимките'}
          </button>
        )}
      </div>
      {error && <p className="alert">{error}</p>}
    </div>
  )
}

function ProductEditor({
  product,
  onSaved,
  onCancel,
  photos,
}: {
  product: Product
  onSaved: (next: Product) => void
  onCancel: () => void
  photos: ReactNode
}) {
  const [name, setName] = useState(product.name)
  const [description, setDescription] = useState(product.description)
  const [draft, setDraft] = useState('')
  const [ingredients, setIngredients] = useState(() => ingredientWords(product.ingredients))
  const [price, setPrice] = useState(String(product.price))
  const [unitLabel, setUnitLabel] = useState(product.unitLabel)
  const [occasion, setOccasion] = useState<Product['occasion']>(product.occasion)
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

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (ingredients.length === 0) {
      setError('Добави поне едно нещо в състава.')
      return
    }
    const amount = Number(price)
    if (!Number.isFinite(amount) || amount < 0.01) {
      setError('Напишете цена.')
      return
    }
    setPending(true)
    setError('')
    try {
      const next = await api<Product>(`/api/admin/products/${product.id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          name: name.trim(),
          description: description.trim(),
          price: amount,
          unitLabel: unitLabel.trim(),
          occasion,
          ingredients,
        }),
      })
      onSaved(next)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Продуктът не се записа.')
    } finally {
      setPending(false)
    }
  }

  return (
    <form className="product-editor" onSubmit={onSubmit}>
      <div className="sheet-heading">
        <h2>Редакция</h2>
        <BackLink />
      </div>
      <label>
        Име
        <input value={name} required maxLength={120} onChange={(event) => setName(event.target.value)} />
      </label>
      <label>
        Описание
        <textarea value={description} required maxLength={500} rows={4} onChange={(event) => setDescription(event.target.value)} />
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
        <input value={price} type="number" required min="0.01" step="0.01" inputMode="decimal" onChange={(event) => setPrice(event.target.value)} />
      </label>
      <label>
        Второ описание
        <input value={unitLabel} maxLength={80} placeholder="6 бр. или Кутия 300 г" onChange={(event) => setUnitLabel(event.target.value)} />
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
      {photos}
      {error && <p className="alert">{error}</p>}
      <div className="editor-actions">
        <button className="solid" type="submit" disabled={pending}>{pending ? 'Записвам…' : 'Запази'}</button>
        <button className="chip" type="button" onClick={onCancel} disabled={pending}>Отказ</button>
      </div>
    </form>
  )
}

function BackLink() {
  return (
    <Link className="sheet-back" to="/#vitri">
      <svg viewBox="0 0 20 20" aria-hidden="true">
        <path d="M12.5 4.5 7 10l5.5 5.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      Назад
    </Link>
  )
}

export function ProductPage() {
  const { id } = useParams()
  const { profile } = useAuth()
  const admin = profile?.role === 'ADMIN'
  const [product, setProduct] = useState<Product | null>(null)
  const [error, setError] = useState('')
  const [shape, setShape] = useState<PhotoShape | null>(null)
  const [gallery, setGallery] = useState<string[] | null>(null)
  const [editing, setEditing] = useState(false)

  useEffect(() => {
    if (!id) {
      return
    }
    let active = true
    setProduct(null)
    setError('')
    setShape(null)
    setGallery(null)
    setEditing(false)
    api<Product>(`/api/products/${id}`)
      .then((next) => {
        if (active) {
          setProduct(next)
        }
      })
      .catch((reason: unknown) => {
        if (active) {
          setError(reason instanceof Error ? reason.message : 'Сладката не се зареди.')
        }
      })
    return () => {
      active = false
    }
  }, [id])

  return (
    <section className={`wrap product-wrap${editing ? ' editing' : ''}`}>
      {error && (
        <>
          <BackLink />
          <p className="alert">{error}</p>
        </>
      )}
      {!product && !error && <p className="hint">Зареждане…</p>}
      {product && (
        <article className={`glass-panel product-sheet${shape ? ` ${shape}` : ''}`}>
          <PhotoReel images={admin && gallery ? gallery : photosOf(product)} onShape={setShape} />
          <div className="sheet-side">
            {admin && editing ? (
              <ProductEditor
                key={product.id}
                product={product}
                onSaved={(next) => {
                  setProduct(next)
                  setEditing(false)
                }}
                onCancel={() => setEditing(false)}
                photos={<PhotoDesk product={product} onSaved={setProduct} onDraft={setGallery} />}
              />
            ) : (
              <>
                <div className="sheet-ingredients">
                  <div className="sheet-heading">
                    <h2>Състав</h2>
                    <div className="sheet-heading-actions">
                      {admin && <button type="button" className="chip" onClick={() => setEditing(true)}>Редактирай</button>}
                      <BackLink />
                    </div>
                  </div>
                  <ul className="ingredient-list">
                    {ingredientWords(product.ingredients).map((word, index) => <li key={`${word}-${index}`}>{word}</li>)}
                  </ul>
                  {admin && <PhotoDesk product={product} onSaved={setProduct} onDraft={setGallery} />}
                </div>
                <div className="sheet-copy">
                  {product.unitLabel && <p className="unit">{product.unitLabel}</p>}
                  <h1>{product.name}</h1>
                  <p>{product.description}</p>
                  <footer>
                    <strong>{euro(product.price)}</strong>
                    <ProductActions product={product} />
                  </footer>
                </div>
              </>
            )}
          </div>
        </article>
      )}
    </section>
  )
}
