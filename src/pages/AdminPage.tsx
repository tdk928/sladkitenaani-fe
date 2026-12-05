import { useEffect, useState } from 'react'
import { api } from '../api'
import { euro, STATUS_LABEL } from '../types'
import type { Order, OrderStatus } from '../types'

const STATUSES = Object.keys(STATUS_LABEL) as OrderStatus[]

export function AdminPage() {
  const [orders, setOrders] = useState<Order[]>([])
  const [error, setError] = useState('')

  function load() {
    api<Order[]>('/api/admin/orders')
      .then(setOrders)
      .catch((reason: unknown) => setError(reason instanceof Error ? reason.message : 'Поръчките не се заредиха.'))
  }

  useEffect(() => {
    load()
  }, [])

  async function changeStatus(order: Order, status: OrderStatus) {
    setError('')
    try {
      const updated = await api<Order>(`/api/admin/orders/${order.id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      })
      setOrders((current) => current.map((item) => item.id === updated.id ? updated : item))
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Статусът не се смени.')
    }
  }

  return (
    <section className="wrap">
      <h1>Поръчки за обаждане</h1>
      <p>В края на деня минаваш списъка, звъниш и сменяш статуса, след като клиентът потвърди.</p>
      {error && <p className="alert">{error}</p>}
      <div className="orders">
        {orders.map((order) => (
          <article key={order.id}>
            <header>
              <strong>{order.orderNumber}</strong>
              <a href={`tel:${order.phone}`}>{order.phone}</a>
            </header>
            <p>{order.firstName} {order.middleName} {order.lastName} · {order.city}</p>
            <p>{order.address}{order.officeName ? ` · ${order.officeName}` : ''}</p>
            <p>{order.items.map((item) => `${item.quantity} × ${item.productName}`).join(', ')}</p>
            <p>{order.itemCount} бр. в тази поръчка · {order.customerCookieCount} бр. общо за този телефон · {euro(order.total)} · за {order.readyOn}</p>
            {order.note && <p className="hint">{order.note}</p>}
            <label>
              Статус
              <select value={order.status} onChange={(event) => void changeStatus(order, event.target.value as OrderStatus)}>
                {STATUSES.map((status) => <option key={status} value={status}>{STATUS_LABEL[status]}</option>)}
              </select>
            </label>
          </article>
        ))}
      </div>
    </section>
  )
}
