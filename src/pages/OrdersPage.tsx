import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { api } from '../api'
import { byNewest, euro, isYambol, STATUS_LABEL } from '../types'
import type { History } from '../types'
import { CalendarIcon, NoteIcon, PhoneIcon, PinIcon, TruckIcon } from '../components/Icons'

const DELIVERY_LABEL = {
  ADDRESS: 'Лично вземане от адрес в Ямбол',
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
            <header className="ticket-top">
              <div>
                <strong>{order.orderNumber}</strong>
                <span className={`badge badge-${order.status}`}>{STATUS_LABEL[order.status]}</span>
              </div>
              <span className="ticket-date"><CalendarIcon />{order.createdAt}</span>
            </header>
            <div className="ticket-body">
              <div className="customer">
                <h2>{order.firstName} {order.lastName}</h2>
                <ul className="info-rows">
                  <li><PhoneIcon /><span>{order.phone}</span></li>
                  <li><PinIcon /><span>{order.city || 'Без населено място'}{order.address && <><br />{order.address}</>}</span></li>
                  <li><TruckIcon /><span>{deliveryLine(order)}</span></li>
                </ul>
                {order.note && <p className="note"><NoteIcon />{order.note}</p>}
                {order.placedAsGuest && <p className="note">Направена като гост, закачена по телефона.</p>}
              </div>
              <dl className="ticket-total">
                <div><dt>Сума</dt><dd>{euro(order.total)}</dd></div>
                <div><dt>Бройки</dt><dd>{order.itemCount} бр.</dd></div>
              </dl>
            </div>
            <ul className="items">
              {order.items.map((item) => <li key={item.id}><b>{item.quantity} ×</b> {item.productName}</li>)}
            </ul>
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
