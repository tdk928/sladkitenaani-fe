import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link } from 'react-router'
import { api } from '../api'
import { useAuth } from '../auth'
import { useCart } from '../cart'
import { euro, tomorrow } from '../types'
import type { DeliveryMethod, Order } from '../types'

export function CheckoutPage() {
  const { profile, updateProfile } = useAuth()
  const { lines, total, clear } = useCart()
  const [asGuest, setAsGuest] = useState(false)
  const [delivery, setDelivery] = useState<DeliveryMethod>('ADDRESS')
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)
  const [done, setDone] = useState<Order | null>(null)

  if (lines.length === 0 && !done) {
    return (
      <section className="wrap narrow">
        <div className="glass-panel">
          <p className="eyebrow">Поръчка</p>
          <h1>Няма какво да поръчаш</h1>
          <Link className="solid" to="/">Към сладките</Link>
        </div>
      </section>
    )
  }

  if (done) {
    return (
      <section className="wrap narrow">
        <div className="glass-panel">
          <p className="eyebrow">Поръчка {done.orderNumber}</p>
          <h1>Приета. Ани ще се обади.</h1>
          <p>На {done.phone}. Ако потвърдиш, сладките ще са готови за {done.readyOn}. Плащане при получаване.</p>
          <Link className="solid" to="/">Обратно към сладките</Link>
        </div>
      </section>
    )
  }

  if (!profile && !asGuest) {
    return (
      <section className="wrap narrow">
        <h1>Как да запишем поръчката</h1>
        <p>Входът не е задължителен. Ако вече имаш профил със същия телефон, гост поръчката пак влиза в историята му.</p>
        <div className="choice">
          <Link className="choice-card" to="/login">
            <strong>Влез</strong>
            <span>Имената, телефонът и адресът се попълват сами. Можеш да ги поправиш.</span>
          </Link>
          <button type="button" className="choice-card" onClick={() => setAsGuest(true)}>
            <strong>Поръчай като гост</strong>
            <span>Само данните за тази доставка. Без парола.</span>
          </button>
        </div>
      </section>
    )
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    setPending(true)
    setError('')
    try {
      const order = await api<Order>('/api/orders', {
        method: 'POST',
        body: JSON.stringify({
          firstName: data.get('firstName'),
          lastName: data.get('lastName'),
          phone: data.get('phone'),
          email: data.get('email'),
          city: data.get('city'),
          address: data.get('address'),
          deliveryMethod: delivery,
          officeName: data.get('officeName'),
          readyOn: data.get('readyOn'),
          note: data.get('note'),
          saveToProfile: data.get('saveToProfile') === 'on',
          items: lines.map((line) => ({ productId: line.product.id, quantity: line.quantity })),
        }),
      })
      if (profile && data.get('saveToProfile') === 'on') {
        updateProfile({
          ...profile,
          firstName: String(data.get('firstName')),
          lastName: String(data.get('lastName')),
          phone: order.phone,
          city: String(data.get('city')),
          address: String(data.get('address')),
        })
      }
      clear()
      setDone(order)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Поръчката не мина.')
    } finally {
      setPending(false)
    }
  }

  return (
    <section className="wrap checkout shop">
      <form className="stack" onSubmit={onSubmit}>
        <h1>Доставка</h1>
        <div className="split">
          <label>
            Име
            <input name="firstName" required defaultValue={profile?.firstName ?? ''} autoComplete="given-name" placeholder="Първо име" />
          </label>
          <label>
            Фамилия
            <input name="lastName" required defaultValue={profile?.lastName ?? ''} autoComplete="family-name" placeholder="Фамилия" />
          </label>
        </div>
        <label>
          Телефон
          <input name="phone" required defaultValue={profile?.phone ?? ''} autoComplete="tel" placeholder="Телефонът трябва да започва с 08 или с +359" />
        </label>
        <label>
          Имейл
          <input name="email" type="email" defaultValue={profile?.email ?? ''} autoComplete="email" placeholder="example@example.com" />
        </label>
        <label>
          Населено място
          <input name="city" required defaultValue={profile?.city ?? ''} autoComplete="address-level2" placeholder="Населено място" />
        </label>
        <label>
          Адрес
          <textarea name="address" rows={4} required maxLength={1000} defaultValue={profile?.address ?? ''} autoComplete="street-address" placeholder="Адрес за доставка" />
        </label>
        <fieldset>
          <legend>Къде да пътуват</legend>
          <label className="radio"><input type="radio" name="delivery" checked={delivery === 'ADDRESS'} onChange={() => setDelivery('ADDRESS')} /> До адрес</label>
          <label className="radio"><input type="radio" name="delivery" checked={delivery === 'ECONT_OFFICE'} onChange={() => setDelivery('ECONT_OFFICE')} /> Офис на Еконт</label>
          <label className="radio"><input type="radio" name="delivery" checked={delivery === 'SPEEDY_OFFICE'} onChange={() => setDelivery('SPEEDY_OFFICE')} /> Офис на Спиди</label>
        </fieldset>
        {delivery !== 'ADDRESS' && (
          <label>
            Офис
            <input name="officeName" required placeholder="Име на офиса" />
          </label>
        )}
        <label>
          За коя дата да са готови
          <input name="readyOn" type="date" required min={tomorrow()} defaultValue={tomorrow()} />
        </label>
        <label>
          Бележка
          <textarea name="note" rows={3} placeholder="Алергии, час за обаждане или нещо важно" />
        </label>
        {profile && <label className="radio"><input name="saveToProfile" type="checkbox" defaultChecked /> Запази поправените данни в профила</label>}
        {error && <p className="alert">{error}</p>}
        <button className="solid" type="submit" disabled={pending}>{pending ? 'Изпращане…' : 'Изпрати поръчката'}</button>
      </form>
      <aside className="summary">
        <p>{lines.reduce((sum, line) => sum + line.quantity, 0)} броя</p>
        <strong>{euro(total)}</strong>
        <ul>
          {lines.map((line) => <li key={line.product.id}>{line.quantity} × {line.product.name}</li>)}
        </ul>
      </aside>
    </section>
  )
}
