import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router'
import { api } from '../api'
import { ProductActions } from '../components/ProductCard'
import { euro, ingredientWords } from '../types'
import type { Product } from '../types'

export function ProductPage() {
  const { id } = useParams()
  const [product, setProduct] = useState<Product | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!id) {
      return
    }
    let active = true
    setProduct(null)
    setError('')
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
    <section className="wrap narrow">
      <Link className="chip back" to="/#vitri">Назад</Link>
      {error && <p className="alert">{error}</p>}
      {!product && !error && <p className="hint">Зареждане…</p>}
      {product && (
        <article className="glass-panel product-sheet">
          <img src={product.imageUrl} alt="" />
          <div>
            <p className="unit">{product.unitLabel}</p>
            <h1>{product.name}</h1>
            <p>{product.description}</p>
            <footer>
              <strong>{euro(product.price)}</strong>
              <ProductActions product={product} />
            </footer>
            <h2>Състав</h2>
            <ul className="ingredient-list">
              {ingredientWords(product.ingredients).map((word, index) => <li key={`${word}-${index}`}>{word}</li>)}
            </ul>
          </div>
        </article>
      )}
    </section>
  )
}
