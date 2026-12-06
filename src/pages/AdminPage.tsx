import { useEffect, useRef, useState } from 'react'
import { api } from '../api'
import { byNewest, euro, isYambol, STATUS_LABEL } from '../types'
import type { Order, OrderItem, OrderStatus } from '../types'

const STATUSES = Object.keys(STATUS_LABEL) as OrderStatus[]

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

function isoDate(value: string) {
  const match = /^(\d{2})\.(\d{2})\.(\d{4})$/.exec(value)
  return match ? `${match[3]}-${match[2]}-${match[1]}` : ''
}

function todayIso() {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Europe/Sofia',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date())
}

function ReadyDate({ order, onSaved }: { order: Order; onSaved: (order: Order) => void }) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')

  function openPicker() {
    const input = inputRef.current
    if (!input || pending) return
    try {
      input.showPicker()
    } catch {
      input.focus()
      input.click()
    }
  }

  async function change(value: string) {
    if (!value || value === isoDate(order.readyOn)) return
    if (value < todayIso()) {
      if (inputRef.current) inputRef.current.value = isoDate(order.readyOn)
      setError('Датата не може да е в миналото.')
      return
    }
    setPending(true)
    setError('')
    try {
      const updated = await api<Order>(`/api/admin/orders/${order.id}/ready-on`, {
        method: 'PATCH',
        body: JSON.stringify({ readyOn: value }),
      })
      onSaved(updated)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Датата не се смени.')
    } finally {
      setPending(false)
    }
  }

  return (
    <li>
      <div className="ready-date">
        <span>Готови за</span>
        <button type="button" onClick={openPicker} disabled={pending}>
          {pending ? 'Записвам…' : order.readyOn}
        </button>
        <input
          ref={inputRef}
          type="date"
          tabIndex={-1}
          aria-label={`Смени датата за готовност. Сега е ${order.readyOn}`}
          min={todayIso()}
          value={isoDate(order.readyOn)}
          disabled={pending}
          onChange={(event) => void change(event.target.value)}
        />
      </div>
      {error && <em className="ready-error">{error}</em>}
    </li>
  )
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
    <div className="item-edit">
      <ul>
        {lines.map((line) => (
          <li key={line.key}>
            <span>{line.name}</span>
            <div className="line-actions">
              <div className="stepper">
                <button type="button" aria-label={`Намали ${line.name}`} disabled={line.quantity <= 1} onClick={() => setQuantity(line.key, line.quantity - 1)}>−</button>
                <span>{line.quantity}</span>
                <button type="button" aria-label={`Увеличи ${line.name}`} disabled={line.quantity >= 99} onClick={() => setQuantity(line.key, line.quantity + 1)}>+</button>
              </div>
              <button type="button" className="remove" onClick={() => { setLines((current) => current.filter((item) => item.key !== line.key)); setSaved(false) }}>
                Махни
              </button>
            </div>
          </li>
        ))}
      </ul>
      <div className="item-save">
        <button type="button" className={`save${saved ? ' saved' : ''}`} disabled={!dirty || pending || lines.length === 0} onClick={() => void save()}>
          {pending ? 'Записвам…' : saved ? 'Записано' : 'Запази продуктите'}
        </button>
        {dirty && <p>След записа общата сума е {euro(goods + order.deliveryFee)}</p>}
      </div>
      <p className={`save-note${saved ? ' on' : ''}`} aria-live="polite">
        {saved ? 'Продуктите са записани.' : error}
      </p>
    </div>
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
    <div className="status-dock">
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
        {pending ? 'Записвам…' : saved ? 'Записано' : 'Запази'}
      </button>
      <p className={`save-note${saved ? ' on' : ''}`} aria-live="polite">
        {saved ? 'Статусът е записан.' : error}
      </p>
    </div>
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
      <div className="chips" role="tablist" aria-label="Филтър по статус">
        {STATUSES.map((status) => (
          <button
            key={status}
            type="button"
            role="tab"
            aria-selected={filter === status}
            className={filter === status ? 'chip on' : 'chip'}
            onClick={() => setFilter(status)}
          >
            {STATUS_LABEL[status]}
          </button>
        ))}
      </div>
      {error && <p className="alert">{error}</p>}
      <div className="orders">
        {visible?.length === 0 && (
          <div className="glass-panel">
            <h2>{filterSummary(filter, 0)}</h2>
          </div>
        )}
        {visible?.map((order) => (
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
              </div>
              <ul className="facts">
                <li><span>Бройки</span><strong>{order.itemCount} бр.</strong></li>
                <li><span>Сума</span><strong>{euro(order.total)}</strong></li>
                <ReadyDate
                  order={order}
                  onSaved={(updated) => setOrders((current) => current === null ? current : byNewest(current.map((item) => item.id === updated.id ? updated : item)))}
                />
                <li><span>Поръчана</span><strong>{order.createdAt}</strong></li>
              </ul>
            </div>
            <ItemEditor
              order={order}
              onSaved={(updated) => setOrders((current) => current === null ? current : byNewest(current.map((item) => item.id === updated.id ? updated : item)))}
            />
            <StatusEditor
              order={order}
              onSaved={(updated) => setOrders((current) => current === null ? current : byNewest(current.map((item) => item.id === updated.id ? updated : item)))}
            />
          </article>
        ))}
      </div>
    </section>
  )
}
