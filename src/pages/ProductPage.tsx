import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useParams } from 'react-router'
import { api } from '../api'
import { useAuth } from '../auth'
import { ProductActions } from '../components/ProductCard'
import { euro, ingredientWords } from '../types'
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

  useEffect(() => {
    if (!id) {
      return
    }
    let active = true
    setProduct(null)
    setError('')
    setShape(null)
    setGallery(null)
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
    <section className="wrap product-wrap">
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
            <div className="sheet-ingredients">
              <div className="sheet-heading">
                <h2>Състав</h2>
                <BackLink />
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
          </div>
        </article>
      )}
    </section>
  )
}
