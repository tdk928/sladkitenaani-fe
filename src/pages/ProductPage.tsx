import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router'
import { api } from '../api'
import { ProductActions } from '../components/ProductCard'
import { euro, ingredientWords } from '../types'
import type { Product } from '../types'

type PhotoShape = 'wide' | 'tall'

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
  const [product, setProduct] = useState<Product | null>(null)
  const [error, setError] = useState('')
  const [shape, setShape] = useState<PhotoShape | null>(null)

  useEffect(() => {
    if (!id) {
      return
    }
    let active = true
    setProduct(null)
    setError('')
    setShape(null)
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

  function readShape(image: HTMLImageElement) {
    if (image.naturalWidth > 0) {
      setShape(image.naturalWidth > image.naturalHeight ? 'wide' : 'tall')
    }
  }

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
          <div className="photo-slot">
            <div className="photo-frame">
              <img
                src={product.imageUrl}
                alt=""
                onLoad={(event) => readShape(event.currentTarget)}
              />
            </div>
          </div>
          <div className="sheet-side">
            <div className="sheet-ingredients">
              <div className="sheet-heading">
                <h2>Състав</h2>
                <BackLink />
              </div>
              <ul className="ingredient-list">
                {ingredientWords(product.ingredients).map((word, index) => <li key={`${word}-${index}`}>{word}</li>)}
              </ul>
            </div>
            <div className="sheet-copy">
              <p className="unit">{product.unitLabel}</p>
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
