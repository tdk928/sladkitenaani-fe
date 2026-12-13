import { Link } from 'react-router'
import { useCart } from '../cart'
import { euro, MINIMUM_ORDER, shopImages } from '../types'

export function CartPage() {
  const { lines, setQuantity, total } = useCart()
  const shortBy = MINIMUM_ORDER - total
  const ready = shortBy <= 0

  if (lines.length === 0) {
    return (
      <section className="wrap narrow">
        <div className="glass-panel">
          <p className="eyebrow">Количка</p>
          <h1>Количката е празна</h1>
          <p>Добави продукти в количката за най-малко {euro(MINIMUM_ORDER)} и завърши своята поръчка.</p>
          <Link className="solid" to="/">Към сладките</Link>
        </div>
      </section>
    )
  }

  return (
    <section className="wrap cart-layout shop">
      <div>
        <p className="eyebrow">Количка</p>
        <h1>Избрани продукти</h1>
        <ul className="lines">
          {lines.map((line) => (
            <li key={line.product.id}>
              <img src={line.product.imageUrl} alt="" style={{ objectPosition: `center ${shopImages(line.product)[0].focusY}%` }} />
              <div>
                <h2>{line.product.name}</h2>
                <p>{euro(line.product.price)} · {line.product.unitLabel}</p>
              </div>
              <div className="stepper">
                <button type="button" aria-label="Намали" onClick={() => setQuantity(line.product.id, line.quantity - 1)}>−</button>
                <span>{line.quantity}</span>
                <button type="button" aria-label="Увеличи" onClick={() => setQuantity(line.product.id, line.quantity + 1)}>+</button>
              </div>
              <strong>{euro(line.product.price * line.quantity)}</strong>
            </li>
          ))}
        </ul>
      </div>
      <aside className="summary">
        <p>Дължима сума</p>
        <strong>{euro(total)}</strong>
        {!ready && (
          <p className="minimum">Направете поръчки за поне още {euro(shortBy)}, за да достигнете минималната сума за поръчка от {euro(MINIMUM_ORDER)}</p>
        )}
        {ready
          ? <Link className="solid" to="/checkout">Продължи</Link>
          : <button className="solid" type="button" disabled>Продължи</button>}
      </aside>
    </section>
  )
}
