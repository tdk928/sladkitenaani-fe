import { useAuth } from '../auth'
import { useCart } from '../cart'
import { euro } from '../types'
import type { Product } from '../types'

export function ProductCard({ product }: { product: Product }) {
  const { profile } = useAuth()
  const { lines, add, setQuantity } = useCart()
  const line = lines.find((item) => item.product.id === product.id)
  const shopping = profile?.role !== 'ADMIN'

  return (
    <article className="card">
      <img src={product.imageUrl} alt="" />
      <div>
        <p className="unit">{product.unitLabel}</p>
        <h3>{product.name}</h3>
        <p>{product.description}</p>
        <footer>
          <strong>{euro(product.price)}</strong>
          {shopping && line
            ? (
              <div className="stepper">
                <button type="button" aria-label="Намали" onClick={() => setQuantity(product.id, line.quantity - 1)}>−</button>
                <span>{line.quantity}</span>
                <button type="button" aria-label="Увеличи" onClick={() => setQuantity(product.id, line.quantity + 1)}>+</button>
              </div>
            )
            : shopping && <button type="button" className="solid" onClick={() => add(product)}>Добави</button>}
        </footer>
      </div>
    </article>
  )
}
