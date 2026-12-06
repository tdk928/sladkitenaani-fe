import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { api } from '../api'
import { byNewest, euro, isYambol, STATUS_LABEL } from '../types'
import type { History } from '../types'

const DELIVERY_LABEL = {
  ADDRESS: 'До адрес',
  ECONT_ADDRESS: 'Еконт до адрес',
  SPEEDY_ADDRESS: 'Спиди до адрес',
  ECONT_OFFICE: 'Еконт до офис',
  SPEEDY_OFFICE: 'Спиди до офис',
} as const

function deliveryLine(order: { deliveryMethod: keyof typeof DELIVERY_LABEL; officeName: string | null; deliveryFee: number; city: string }) {
  const where = order.officeName ? `${DELIVERY_LABEL[order.deliveryMethod]} · ${order.officeName}` : DELIVERY_LABEL[order.deliveryMethod]
  if (order.deliveryFee > 0) {
    return `${where} · ${euro(order.deliveryFee)}`
  }
  if (order.deliveryMethod === 'ADDRESS' && isYambol(order.city)) {
    return `${where} · безплатна`
  }
  return where
}

export function OrdersPage() {
  const [history, setHistory] = useState<History | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    api<History>('/api/orders/mine')
      .then(setHistory)
      .catch((reason: unknown) => setError(reason instanceof Error ? reason.message : 'Историята не се зареди.'))
  }, [])

  const orders = history ? byNewest(history.orders) : null
  const count = orders?.length ?? 0

  return (
    <section className="wrap shop">
      <header className="admin-head">
        <div>
          <p className="eyebrow">История</p>
          <h1>Твоите поръчки</h1>
        </div>
        {history && (
          <p>{count === 1 ? '1 поръчка' : `${count} поръчки`} · общо {history.totalCookies} сладки, включително като гост.</p>
        )}
      </header>
      {error && <p className="alert">{error}</p>}
      <div className="orders">
        {orders?.map((order) => (
          <article key={order.id} className={`ticket ticket-${order.status}`}>
            <header>
              <div>
                <strong>{order.orderNumber}</strong>
                <span className={`badge badge-${order.status}`}>{STATUS_LABEL[order.status]}</span>
              </div>
            </header>
            <div className="ticket-body">
              <div>
                <h2>{order.firstName} {order.lastName}</h2>
                <a className="call" href={`tel:${order.phone}`}>{order.phone}</a>
                <p>{order.city || 'Без населено място'}</p>
                {order.address && <p>{order.address}</p>}
                <p>{deliveryLine(order)}</p>
                {order.note && <p className="note">{order.note}</p>}
                {order.placedAsGuest && <p className="note">Направена като гост, закачена по телефона.</p>}
              </div>
              <ul className="facts">
                <li><span>Бройки</span><strong>{order.itemCount} бр.</strong></li>
                <li><span>Сума</span><strong>{euro(order.total)}</strong></li>
                <li><span>Готови за</span><strong>{order.readyOn}</strong></li>
                <li><span>Поръчана</span><strong>{order.createdAt}</strong></li>
              </ul>
            </div>
            <p className="items">{order.items.map((item) => `${item.quantity} × ${item.productName}`).join('   ·   ')}</p>
          </article>
        ))}
      </div>
      {orders?.length === 0 && (
        <div className="glass-panel">
          <h2>Още няма поръчки</h2>
          <Link className="solid" to="/">Към сладките</Link>
        </div>
      )}
    </section>
  )
}
