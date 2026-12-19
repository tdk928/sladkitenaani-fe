import { useEffect, useState } from 'react'
import { api } from '../api'
import { byNewest, euro, isYambol, STATUS_LABEL } from '../types'
import type { Order, OrderItem, OrderStatus } from '../types'
import { CalendarIcon, NoteIcon, PhoneIcon, PinIcon, TrashIcon, TruckIcon } from '../components/Icons'

const STATUSES = Object.keys(STATUS_LABEL) as OrderStatus[]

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

type DraftLine = {
  key: string
  itemId: string | null
  productId: string | null
  name: string
  unitPrice: number
  quantity: number
}

function draftsOf(items: OrderItem[]): DraftLine[] {
  return items.map((item) => ({
    key: item.id,
    itemId: item.id,
    productId: item.productId,
    name: item.productName,
    unitPrice: item.unitPrice,
    quantity: item.quantity,
  }))
}

function lineSignature(lines: DraftLine[]) {
  return lines.map((line) => `${line.itemId ?? line.productId}:${line.quantity}`).join('|')
}

function keepArrivalOrder(current: DraftLine[], incoming: DraftLine[]) {
  const incomingByKey = new Map(incoming.map((line) => [line.key, line]))
  const kept = current.flatMap((line) => {
    const next = incomingByKey.get(line.key)
    return next ? [next] : []
  })
  const seen = new Set(kept.map((line) => line.key))
  return [...kept, ...incoming.filter((line) => !seen.has(line.key))]
}

function ItemEditor({ order, onSaved }: { order: Order; onSaved: (order: Order) => void }) {
  const [lines, setLines] = useState<DraftLine[]>(() => draftsOf(order.items))
  const [pending, setPending] = useState(false)
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState('')
  const dirty = lineSignature(lines) !== lineSignature(draftsOf(order.items))
  const goods = lines.reduce((sum, line) => sum + line.unitPrice * line.quantity, 0)

  useEffect(() => {
    setLines((current) => keepArrivalOrder(current, draftsOf(order.items)))
    setSaved(false)
    setError('')
  }, [order])

  function setQuantity(key: string, quantity: number) {
    const next = Math.min(99, Math.max(1, quantity))
    setLines((current) => current.map((line) => line.key === key ? { ...line, quantity: next } : line))
    setSaved(false)
  }

  async function save() {
    if (lines.length === 0) {
      setError('Остави поне един продукт.')
      return
    }
    setPending(true)
    setSaved(false)
    setError('')
    try {
      const updated = await api<Order>(`/api/admin/orders/${order.id}/items`, {
        method: 'PATCH',
        body: JSON.stringify({
          items: lines.map((line) => line.itemId
            ? { itemId: line.itemId, quantity: line.quantity }
            : { productId: line.productId, quantity: line.quantity }),
        }),
      })
      onSaved(updated)
      setSaved(true)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Продуктите не се записаха.')
    } finally {
      setPending(false)
    }
  }

  return (
    <section className="panel item-edit">
      <h3>Продукти</h3>
      <ul>
        {lines.map((line) => (
          <li key={line.key}>
            <span className="line-name">{line.name}</span>
            <span className="line-price">{euro(line.unitPrice * line.quantity)}</span>
            <div className="line-actions">
              <div className="stepper">
                <button type="button" aria-label={`Намали ${line.name}`} disabled={line.quantity <= 1} onClick={() => setQuantity(line.key, line.quantity - 1)}>−</button>
                <span>{line.quantity}</span>
                <button type="button" aria-label={`Увеличи ${line.name}`} disabled={line.quantity >= 99} onClick={() => setQuantity(line.key, line.quantity + 1)}>+</button>
              </div>
              <button
                type="button"
                className="remove"
                aria-label={`Махни ${line.name}`}
                title="Махни от поръчката"
                onClick={() => { setLines((current) => current.filter((item) => item.key !== line.key)); setSaved(false) }}
              >
                <TrashIcon />
              </button>
            </div>
          </li>
        ))}
      </ul>
      {(dirty || pending || saved) && (
        <div className="item-save">
          {dirty && <p>Нова сума с доставката: <strong>{euro(goods + order.deliveryFee)}</strong></p>}
          <button type="button" className={`save${saved ? ' saved' : ''}`} disabled={!dirty || pending || lines.length === 0} onClick={() => void save()}>
            {pending ? 'Записвам…' : saved ? 'Записано' : 'Запази продуктите'}
          </button>
        </div>
      )}
      <p className={`save-note${saved ? ' on' : ''}`} aria-live="polite">
        {saved ? 'Продуктите са записани.' : error}
      </p>
    </section>
  )
}

function StatusEditor({ order, onSaved }: { order: Order; onSaved: (order: Order) => void }) {
  const [status, setStatus] = useState(order.status)
  const [pending, setPending] = useState(false)
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState('')
  const changed = status !== order.status

  useEffect(() => {
    setStatus(order.status)
  }, [order.status])

  async function save() {
    setPending(true)
    setSaved(false)
    setError('')
    try {
      const updated = await api<Order>(`/api/admin/orders/${order.id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      })
      onSaved(updated)
      setSaved(true)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Статусът не се смени.')
    } finally {
      setPending(false)
    }
  }

  return (
    <section className="panel status-dock">
      <h3>Статус</h3>
      <div className="status-pills" role="radiogroup" aria-label="Статус">
        {STATUSES.map((item) => (
          <button
            key={item}
            type="button"
            role="radio"
            aria-checked={status === item}
            className={`pill pill-${item}${status === item ? ' on' : ''}${order.status === item ? ' current' : ''}`}
            onClick={() => { setStatus(item); setSaved(false) }}
          >
            {STATUS_LABEL[item]}
          </button>
        ))}
      </div>
      <button
        type="button"
        className={`save${saved ? ' saved' : ''}`}
        disabled={!changed || pending}
        onClick={() => void save()}
      >
        {pending ? 'Записвам…' : saved ? 'Записано' : changed ? `Запази „${STATUS_LABEL[status]}“` : 'Избери нов статус'}
      </button>
      <p className={`save-note${saved ? ' on' : ''}`} aria-live="polite">
        {saved ? 'Статусът е записан.' : error}
      </p>
    </section>
  )
}

function filterSummary(status: OrderStatus, count: number) {
  if (status === 'PENDING') {
    if (count === 0) return 'Няма поръчки, които чакат обаждане.'
    return count === 1 ? '1 поръчка чака преглед' : `${count} поръчки чакат преглед`
  }
  const label = STATUS_LABEL[status]
  if (count === 0) return `Няма поръчки със статус „${label}“.`
  return count === 1 ? `1 поръчка · ${label}` : `${count} поръчки · ${label}`
}

export function AdminPage() {
  const [orders, setOrders] = useState<Order[] | null>(null)
  const [filter, setFilter] = useState<OrderStatus>('PENDING')
  const [error, setError] = useState('')

  useEffect(() => {
    api<Order[]>('/api/admin/orders')
      .then((found) => setOrders(byNewest(found)))
      .catch((reason: unknown) => setError(reason instanceof Error ? reason.message : 'Поръчките не се заредиха.'))
  }, [])

  const visible = orders?.filter((order) => order.status === filter) ?? null

  return (
    <section className="wrap admin">
      <header className="admin-head">
        <div>
          <p className="eyebrow">Кухнята</p>
          <h1>Поръчки</h1>
        </div>
        <p>{visible === null ? 'Зареждане…' : filterSummary(filter, visible.length)}</p>
      </header>
      <div className="status-tabs" role="tablist" aria-label="Филтър по статус">
        {STATUSES.map((status) => (
          <button
            key={status}
            type="button"
            role="tab"
            aria-selected={filter === status}
            className={`status-tab tab-${status}${filter === status ? ' on' : ''}`}
            onClick={() => setFilter(status)}
          >
            <span className="tab-label">{STATUS_LABEL[status]}</span>
            {orders && <span className="tab-count">{orders.filter((order) => order.status === status).length}</span>}
          </button>
        ))}
      </div>
      {error && <p className="alert">{error}</p>}
      <div className="orders">
        {visible?.length === 0 && (
          <div className="glass-panel empty-panel">
            <h2>{filterSummary(filter, 0)}</h2>
          </div>
        )}
        {visible?.map((order) => (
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
                <a className="call" href={`tel:${order.phone}`}><PhoneIcon />{order.phone}</a>
                <ul className="info-rows">
                  <li><PinIcon /><span>{order.city || 'Без населено място'}{order.address && <><br />{order.address}</>}</span></li>
                  <li><TruckIcon /><span>{deliveryLine(order)}</span></li>
                </ul>
                {order.note && <p className="note"><NoteIcon />{order.note}</p>}
              </div>
              <dl className="ticket-total">
                <div><dt>Сума</dt><dd>{euro(order.total)}</dd></div>
                <div><dt>Бройки</dt><dd>{order.itemCount} бр.</dd></div>
              </dl>
            </div>
            <div className="ticket-panels">
              <ItemEditor
                order={order}
                onSaved={(updated) => setOrders((current) => current === null ? current : byNewest(current.map((item) => item.id === updated.id ? updated : item)))}
              />
              <StatusEditor
                order={order}
                onSaved={(updated) => setOrders((current) => current === null ? current : byNewest(current.map((item) => item.id === updated.id ? updated : item)))}
              />
            </div>
          </article>
        ))}
      </div>
    </section>
  )
}
