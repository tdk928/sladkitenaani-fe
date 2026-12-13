import { Link } from 'react-router'
import { useAuth } from '../auth'
import { useCart } from '../cart'
import { cardFit, euro, shopImages } from '../types'
import type { Product } from '../types'

export function ProductActions({ product }: { product: Product }) {
  const { profile } = useAuth()
  const { lines, add, setQuantity } = useCart()
  const line = lines.find((item) => item.product.id === product.id)
  if (profile?.role === 'ADMIN') {
    return null
  }
  if (line) {
    return (
      <div className="stepper">
        <button type="button" aria-label="Намали" onClick={() => setQuantity(product.id, line.quantity - 1)}>−</button>
        <span>{line.quantity}</span>
        <button type="button" aria-label="Увеличи" onClick={() => setQuantity(product.id, line.quantity + 1)}>+</button>
      </div>
    )
  }
  return <button type="button" className="solid" onClick={() => add(product)}>Добави</button>
}

export function ProductCard({ product }: { product: Product }) {
  const cover = shopImages(product)[0]
  return (
    <article className="card">
      <Link className="card-open" to={`/products/${product.id}`}>
        <img
          src={cover.url}
          alt=""
          style={{ objectPosition: `center ${cover.focusY}%` }}
          onLoad={(event) => {
            event.currentTarget.style.objectFit = cardFit(event.currentTarget.naturalWidth, event.currentTarget.naturalHeight)
          }}
        />
        <div>
          {product.unitLabel && <p className="unit">{product.unitLabel}</p>}
          <h3>{product.name}</h3>
          <p>{product.description}</p>
        </div>
      </Link>
      <footer>
        <strong>{euro(product.price)}</strong>
        <ProductActions product={product} />
      </footer>
    </article>
  )
}
