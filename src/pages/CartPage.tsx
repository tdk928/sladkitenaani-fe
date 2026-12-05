import { Link } from 'react-router'
import { useCart } from '../cart'
import { euro } from '../types'

export function CartPage() {
  const { lines, setQuantity, total } = useCart()

  if (lines.length === 0) {
    return (
      <section className="wrap narrow">
        <div className="glass-panel">
          <p className="eyebrow">Количка</p>
          <h1>Количката е празна</h1>
          <p>Добави кутия от витрината и се върни тук.</p>
          <Link className="solid" to="/">Към сладките</Link>
        </div>
      </section>
    )
  }

  return (
    <section className="wrap cart-layout shop">
      <div>
        <p className="eyebrow">Количка</p>
        <h1>Избраните сладки</h1>
        <ul className="lines">
          {lines.map((line) => (
            <li key={line.product.id}>
              <img src={line.product.imageUrl} alt="" />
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
        <p>Общо</p>
        <strong>{euro(total)}</strong>
        <p className="hint">Сумата се смята от цените в момента на поръчката. Плащането е при получаване, след като Ани потвърди по телефона.</p>
        <Link className="solid" to="/checkout">Продължи</Link>
      </aside>
    </section>
  )
}
