import { useEffect, useRef, useState } from 'react'
import type { FormEvent, ReactNode } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { api } from '../api'
import { useAuth } from '../auth'
import { ProductActions } from '../components/ProductCard'
import { OCCASIONS, cardFit, euro, ingredientWords, shopImages } from '../types'
import type { Product } from '../types'

const MAX_PHOTOS = 8
const PLACEHOLDER = '/api/media/default.svg'

type PhotoShape = 'wide' | 'tall'

function photosOf(product: Product) {
  return shopImages(product).map((image) => image.url)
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
  const savedImages = shopImages(product).filter((image) => image.url !== PLACEHOLDER)
  const saved = savedImages.map((image) => image.url)
  const [keep, setKeep] = useState(saved)
  const [added, setAdded] = useState<DraftPhoto[]>([])
  const [focus, setFocus] = useState(savedImages[0]?.focusY ?? 50)
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)
  const focusByUrl = useRef(new Map<string, number>())
  const drag = useRef<{ y: number; focus: number } | null>(null)
  const fit = useRef<'contain' | 'cover'>('contain')
  const orderDrag = useRef<{ url: string; from: number; x: number; y: number; moved: boolean } | null>(null)
  const focusRef = useRef(focus)
  const keepRef = useRef(keep)
  const gapRef = useRef<number | null>(null)
  const [lift, setLift] = useState<{ url: string; x: number; y: number } | null>(null)
  const [gap, setGap] = useState<number | null>(null)
  focusRef.current = focus
  keepRef.current = keep
  const savedKey = savedImages.map((image) => `${image.url}:${image.focusY}`).join('|')

  useEffect(() => {
    const images = shopImages(product).filter((image) => image.url !== PLACEHOLDER)
    focusByUrl.current = new Map(images.map((image) => [image.url, image.focusY]))
    setKeep(images.map((image) => image.url))
    setFocus(images[0]?.focusY ?? 50)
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

  function removeKept(url: string) {
    setKeep((current) => {
      const next = current.filter((item) => item !== url)
      if (current[0] === url) {
        setFocus(next[0] ? (focusByUrl.current.get(next[0]) ?? 50) : 50)
      }
      return next
    })
  }

  function placeGap(x: number, y: number) {
    const items = [...document.querySelectorAll<HTMLElement>('.photo-desk li[data-url]:not(.photo-floating)')]
    let index = 0
    for (const item of items) {
      const box = item.getBoundingClientRect()
      const midX = box.left + box.width / 2
      const midY = box.top + box.height / 2
      const row = box.height * 0.45
      if (midY < y - row || (Math.abs(midY - y) <= row && midX < x)) {
        index += 1
      }
    }
    return index
  }

  function finishOrder() {
    const gesture = orderDrag.current
    const place = gapRef.current
    orderDrag.current = null
    gapRef.current = null
    setLift(null)
    setGap(null)
    if (!gesture?.moved || place === null) {
      return
    }
    const current = keepRef.current
    const rest = current.filter((url) => url !== gesture.url)
    const at = Math.max(0, Math.min(place, rest.length))
    const next = [...rest.slice(0, at), gesture.url, ...rest.slice(at)]
    if (next.join('|') === current.join('|')) {
      return
    }
    if (current[0] !== next[0]) {
      if (current[0]) {
        focusByUrl.current.set(current[0], focusRef.current)
      }
      setFocus(focusByUrl.current.get(next[0]) ?? 50)
    }
    keepRef.current = next
    setKeep(next)
  }

  function removeAdded(key: string) {
    setAdded((current) => {
      const photo = current.find((item) => item.key === key)
      if (photo) {
        URL.revokeObjectURL(photo.preview)
      }
      const next = current.filter((item) => item.key !== key)
      if (keep.length === 0 && current[0]?.key === key) {
        setFocus(50)
      }
      return next
    })
  }

  function photoTile(url: string, floating: boolean) {
    const index = ordered.indexOf(url)
    return (
      <li
        key={url}
        data-url={url}
        className={floating ? 'photo-floating' : ordered[0] === url ? 'is-cover' : undefined}
        style={floating && lift ? { left: lift.x, top: lift.y } : undefined}
        onPointerDown={(event) => {
          if (floating || orderDrag.current || (event.target as HTMLElement).closest('button')) {
            return
          }
          orderDrag.current = { url, from: index, x: event.clientX, y: event.clientY, moved: false }
          const move = (ev: PointerEvent) => {
            const gesture = orderDrag.current
            if (!gesture) {
              return
            }
            const distance = (ev.clientX - gesture.x) ** 2 + (ev.clientY - gesture.y) ** 2
            if (!gesture.moved) {
              if (distance < 36) {
                return
              }
              gesture.moved = true
              gapRef.current = gesture.from
              setGap(gesture.from)
              setLift({ url, x: ev.clientX, y: ev.clientY })
              return
            }
            setLift({ url, x: ev.clientX, y: ev.clientY })
            const next = placeGap(ev.clientX, ev.clientY)
            if (next !== gapRef.current) {
              gapRef.current = next
              setGap(next)
            }
          }
          const end = () => {
            window.removeEventListener('pointermove', move)
            window.removeEventListener('pointerup', end)
            window.removeEventListener('pointercancel', end)
            finishOrder()
          }
          window.addEventListener('pointermove', move)
          window.addEventListener('pointerup', end)
          window.addEventListener('pointercancel', end)
        }}
      >
        <img src={url} alt="" style={{ objectPosition: `center ${index === 0 ? coverFocus : (focusByUrl.current.get(url) ?? 50)}%` }} />
        {!floating && <button type="button" aria-label={`Махни снимка ${index + 1}`} onClick={() => removeKept(url)}>×</button>}
      </li>
    )
  }

  const resting = lift ? keep.filter((url) => url !== lift.url) : keep
  const ordered = lift && gap !== null
    ? [...resting.slice(0, gap), lift.url, ...resting.slice(gap)]
    : keep
  const slots: Array<{ kind: 'gap' } | { kind: 'photo'; url: string }> = []
  if (lift && gap !== null) {
    resting.forEach((url, index) => {
      if (index === gap) {
        slots.push({ kind: 'gap' })
      }
      slots.push({ kind: 'photo', url })
    })
    if (gap >= resting.length) {
      slots.push({ kind: 'gap' })
    }
  } else {
    keep.forEach((url) => slots.push({ kind: 'photo', url }))
  }
  const cover = ordered[0] ?? added[0]?.preview
  const coverFocus = ordered[0] && ordered[0] !== keep[0] ? (focusByUrl.current.get(ordered[0]) ?? 50) : focus
  const savedCover = keep[0] ? (focusByUrl.current.get(keep[0]) ?? 50) : 50
  const dirty = added.length > 0 || keep.join('|') !== saved.join('|') || focus !== savedCover

  async function save() {
    const body = new FormData()
    for (const url of keep) {
      body.append('keep', url)
    }
    for (const photo of added) {
      body.append('photos', photo.file)
    }
    body.set('focus', String(focus))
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
      {cover && (
        <div
          className="cover-frame"
          role="slider"
          aria-label="Центрирай снимката в списъка"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={focus}
          aria-orientation="vertical"
          tabIndex={0}
          onPointerDown={(event) => {
            drag.current = { y: event.clientY, focus }
            try {
              event.currentTarget.setPointerCapture(event.pointerId)
            } catch {
              drag.current = { y: event.clientY, focus }
            }
          }}
          onPointerMove={(event) => {
            if (!drag.current) {
              return
            }
            const delta = (drag.current.y - event.clientY) / 1.8
            const next = fit.current === 'contain' ? drag.current.focus - delta : drag.current.focus + delta
            setFocus(Math.round(Math.min(100, Math.max(0, next))))
          }}
          onPointerUp={() => {
            drag.current = null
          }}
          onPointerCancel={() => {
            drag.current = null
          }}
        >
          <img
            src={cover}
            alt=""
            style={{ objectPosition: `center ${coverFocus}%` }}
            onLoad={(event) => {
              const next = cardFit(event.currentTarget.naturalWidth, event.currentTarget.naturalHeight)
              fit.current = next
              event.currentTarget.style.objectFit = next
            }}
          />
        </div>
      )}
      <p className="hint">Хвани снимка и я плъзни до мястото ѝ. Другите се отдръпват. Първата се вижда в списъка. В голямата рамка я местиш нагоре/надолу или натисни „Центрирай“. Махни с ×.</p>
      {(keep.length > 0 || added.length > 0) && (
        <ul className="photo-picks">
          {slots.map((slot) => slot.kind === 'gap' ? <li key="gap" className="photo-gap" aria-hidden="true" /> : photoTile(slot.url, false))}
          {lift && photoTile(lift.url, true)}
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
        {cover && (
          <button
            type="button"
            className="chip"
            disabled={focus === 50}
            onClick={() => {
              setFocus(50)
              if (keep[0]) {
                focusByUrl.current.set(keep[0], 50)
              }
            }}
          >
            Центрирай
          </button>
        )}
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
      <label>
        Второ описание
        <input value={unitLabel} maxLength={80} placeholder="6 бр. или Кутия 300 г" onChange={(event) => setUnitLabel(event.target.value)} />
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
          value={price}
          type="number"
          required
          min="0.01"
          step="0.01"
          inputMode="decimal"
          onChange={(event) => setPrice(event.target.value)}
          onWheel={(event) => event.currentTarget.blur()}
        />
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
  const navigate = useNavigate()
  const { profile } = useAuth()
  const admin = profile?.role === 'ADMIN'
  const [product, setProduct] = useState<Product | null>(null)
  const [error, setError] = useState('')
  const [shape, setShape] = useState<PhotoShape | null>(null)
  const [gallery, setGallery] = useState<string[] | null>(null)
  const [editing, setEditing] = useState(false)
  const [removing, setRemoving] = useState(false)

  async function removeProduct() {
    if (!product || removing) {
      return
    }
    if (!window.confirm(`Изтрий „${product.name}“ от витрината?`)) {
      return
    }
    setRemoving(true)
    setError('')
    try {
      await api(`/api/admin/products/${product.id}`, { method: 'DELETE' })
      navigate('/#vitri')
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Продуктът не се изтри.')
      setRemoving(false)
    }
  }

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
                <div className="sheet-copy">
                  <div className="sheet-heading">
                    {product.unitLabel && <p className="unit">{product.unitLabel}</p>}
                    <div className="sheet-heading-actions">
                      {admin && <button type="button" className="chip" onClick={() => setEditing(true)}>Редактирай</button>}
                      {admin && (
                        <button type="button" className="chip danger" disabled={removing} onClick={() => void removeProduct()}>
                          {removing ? 'Изтривам…' : 'Изтрий'}
                        </button>
                      )}
                      <BackLink />
                    </div>
                  </div>
                  <h1>{product.name}</h1>
                  <p>{product.description}</p>
                </div>
                <div className="sheet-lower">
                  <div className="sheet-ingredients">
                    <h2>Състав</h2>
                    <ul className="ingredient-list">
                      {ingredientWords(product.ingredients).map((word, index) => <li key={`${word}-${index}`}>{word}</li>)}
                    </ul>
                    {admin && <PhotoDesk product={product} onSaved={setProduct} onDraft={setGallery} />}
                  </div>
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
