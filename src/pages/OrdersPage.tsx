import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { api } from '../api'
import { euro, STATUS_LABEL } from '../types'
import type { History } from '../types'

export function OrdersPage() {
  const [history, setHistory] = useState<History | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    api<History>('/api/orders/mine')
      .then(setHistory)
      .catch((reason: unknown) => setError(reason instanceof Error ? reason.message : 'Историята не се зареди.'))
  }, [])

  return (
    <section className="wrap">
      <h1>Твоите поръчки</h1>
      {history && <p className="lifetime">Общо {history.totalCookies} сладки по този телефон, включително поръчките като гост.</p>}
      {error && <p className="alert">{error}</p>}
      <div className="orders">
        {history?.orders.map((order) => (
          <article key={order.id}>
            <header>
              <strong>{order.orderNumber}</strong>
              <span>{STATUS_LABEL[order.status]}</span>
            </header>
            <p>{order.itemCount} бр. · {euro(order.total)} · за {order.readyOn}</p>
            <p>{order.items.map((item) => `${item.quantity} × ${item.productName}`).join(', ')}</p>
            {order.placedAsGuest && <p className="hint">Направена като гост, закачена по телефона.</p>}
          </article>
        ))}
      </div>
      {history?.orders.length === 0 && <p>Още няма поръчки. <Link to="/">Към витрината</Link></p>}
    </section>
  )
}
