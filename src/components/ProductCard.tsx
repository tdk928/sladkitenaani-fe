import { euro } from '../types'
import type { Product } from '../types'
import { useCart } from '../cart'

export function ProductCard({ product }: { product: Product }) {
  const { lines, add, setQuantity } = useCart()
  const line = lines.find((item) => item.product.id === product.id)

  return (
    <article className="card">
      <img src={product.imageUrl} alt="" />
      <div>
        <p className="unit">{product.unitLabel}</p>
        <h3>{product.name}</h3>
        <p>{product.description}</p>
        <footer>
          <strong>{euro(product.price)}</strong>
          {line
            ? (
              <div className="stepper">
                <button type="button" aria-label="Намали" onClick={() => setQuantity(product.id, line.quantity - 1)}>−</button>
                <span>{line.quantity}</span>
                <button type="button" aria-label="Увеличи" onClick={() => setQuantity(product.id, line.quantity + 1)}>+</button>
              </div>
            )
            : <button type="button" className="solid" onClick={() => add(product)}>Добави</button>}
        </footer>
      </div>
    </article>
  )
}
