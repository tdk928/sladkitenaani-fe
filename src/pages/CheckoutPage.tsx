import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { Link } from 'react-router'
import { api } from '../api'
import { useAuth } from '../auth'
import { useCart } from '../cart'
import { cyrillicCity, euro, isCyrillicCity, isYambol, MINIMUM_ORDER } from '../types'
import type { CourierOffice, DeliveryMethod, DeliveryQuote, Order } from '../types'

const FALLBACK_QUOTE: DeliveryQuote = {
  yambol: false,
  econtOffice: 4.49,
  econtAddress: 6.7,
  speedyOffice: 2.77,
  speedyAddress: 5.33,
}

const FARE_NAME: Record<DeliveryMethod, string> = {
  ADDRESS: 'Лично вземане от адрес в Ямбол',
  ECONT_ADDRESS: 'Еконт до адрес',
  SPEEDY_ADDRESS: 'Спиди до адрес',
  ECONT_OFFICE: 'Еконт до офис',
  SPEEDY_OFFICE: 'Спиди до офис',
}

function chosenFee(delivery: DeliveryMethod | null, yambol: boolean, quote: DeliveryQuote) {
  if (delivery === null) {
    return null
  }
  if (delivery === 'ADDRESS') {
    return yambol ? 0 : null
  }
  if (delivery === 'ECONT_ADDRESS') {
    return quote.econtAddress
  }
  if (delivery === 'SPEEDY_ADDRESS') {
    return quote.speedyAddress
  }
  if (delivery === 'ECONT_OFFICE') {
    return quote.econtOffice
  }
  if (delivery === 'SPEEDY_OFFICE') {
    return quote.speedyOffice
  }
  return null
}

export function CheckoutPage() {
  const { profile, updateProfile } = useAuth()
  const { lines, total, clear } = useCart()
  const [asGuest, setAsGuest] = useState(false)
  const [delivery, setDelivery] = useState<DeliveryMethod | null>(null)
  const [city, setCity] = useState('')
  const [address, setAddress] = useState('')
  const [quote, setQuote] = useState<DeliveryQuote>(FALLBACK_QUOTE)
  const [offices, setOffices] = useState<CourierOffice[]>([])
  const [officesNote, setOfficesNote] = useState('')
  const [officeName, setOfficeName] = useState('')
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)
  const [done, setDone] = useState<Order | null>(null)
  const [shopPhone, setShopPhone] = useState('')
  const yambol = isYambol(city)
  const pickup = delivery === 'ADDRESS'
  const fee = chosenFee(delivery, yambol, quote)
  const toCourierAddress = delivery === 'ECONT_ADDRESS' || delivery === 'SPEEDY_ADDRESS'
  const toOffice = delivery === 'ECONT_OFFICE' || delivery === 'SPEEDY_OFFICE'
  const cityReadyForOffices = city.trim().length >= 2
  const addressMissing = toCourierAddress && address.trim() === ''

  useEffect(() => {
    api<{ phone: string }>('/api/shop')
      .then((shop) => setShopPhone(shop.phone))
      .catch(() => setShopPhone(''))
  }, [])

  useEffect(() => {
    if (!isYambol(city)) {
      return
    }
    // Ако клиентът сам напише Ямбол, остава само лично вземане.
    setDelivery((current) => (current === 'ADDRESS' ? current : 'ADDRESS'))
    setAddress('')
  }, [city])

  useEffect(() => {
    let active = true
    const handle = setTimeout(() => {
      const params = new URLSearchParams({ city: city.trim() })
      api<DeliveryQuote>(`/api/delivery-quote?${params}`)
        .then((found) => {
          if (active) {
            setQuote(found)
          }
        })
        .catch(() => {
          if (active) {
            setQuote({ ...FALLBACK_QUOTE, yambol })
          }
        })
    }, 300)
    return () => {
      active = false
      clearTimeout(handle)
    }
  }, [city, yambol])

  useEffect(() => {
    setOfficeName('')
    if (!toOffice) {
      setOffices([])
      setOfficesNote('')
      return
    }
    if (!cityReadyForOffices) {
      setOffices([])
      setOfficesNote('Напиши населеното място, за да се покажат офисите.')
      return
    }
    let active = true
    setOfficesNote('Зареждане на офисите…')
    const handle = setTimeout(() => {
      const params = new URLSearchParams({ courier: delivery!, city: city.trim() })
      api<CourierOffice[]>(`/api/offices?${params}`)
        .then((found) => {
          if (!active) {
            return
          }
          setOffices(found)
          setOfficesNote(found.length === 0 ? 'В това място няма офис.' : '')
        })
        .catch((reason: unknown) => {
          if (!active) {
            return
          }
          setOffices([])
          setOfficesNote(reason instanceof Error ? reason.message : 'Офисите не се заредиха.')
        })
    }, 300)
    return () => {
      active = false
      clearTimeout(handle)
    }
  }, [delivery, city, toOffice, cityReadyForOffices])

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
          <h1 className="accepted">Поръчката Ви е приета успешно. Очаквайте обаждане от нашия екип за потвърждение.</h1>
          <p>
            Ние ще се свържем с Вас за потвърждение на поръчката Ви. Плащането се извършва при получаване на продуктите. За контакт и други въпроси:{' '}
            {shopPhone ? <a className="shop-phone" href={`tel:${shopPhone}`}>{shopPhone}</a> : '…'}
          </p>
          <Link className="solid" to="/">Обратно към сладките</Link>
        </div>
      </section>
    )
  }

  if (total < MINIMUM_ORDER) {
    return (
      <section className="wrap narrow">
        <div className="glass-panel">
          <p className="eyebrow">Поръчка</p>
          <h1>Минимумът е {euro(MINIMUM_ORDER)}</h1>
          <p>Сладките са {euro(total)}. Добави още {euro(MINIMUM_ORDER - total)}, за да продължиш.</p>
          <Link className="solid" to="/">Към сладките</Link>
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
            <span>Имената и телефонът се попълват сами. Можеш да ги поправиш.</span>
          </Link>
          <button type="button" className="choice-card" onClick={() => setAsGuest(true)}>
            <strong>Поръчай като гост</strong>
            <span>Само данните за тази доставка. Без парола.</span>
          </button>
        </div>
      </section>
    )
  }

  function choosePickup() {
    setDelivery('ADDRESS')
    setCity('Ямбол')
    setAddress('')
    setOfficeName('')
  }

  function chooseCourier(method: Exclude<DeliveryMethod, 'ADDRESS'>) {
    setDelivery(method)
    setOfficeName('')
    // Изход от лично вземане: отключване на полетата и чистене на Ямбол,
    // иначе useEffect пак би върнал ADDRESS.
    if (pickup || isYambol(city)) {
      setCity('')
      setAddress('')
    }
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!isCyrillicCity(city)) {
      setError('Напишете населеното място на кирилица.')
      return
    }
    if (yambol && delivery !== 'ADDRESS') {
      setError('За Ямбол е лично вземане от адрес.')
      return
    }
    if (delivery === null || fee === null) {
      setError('Избери как да пътуват сладките.')
      return
    }
    if (toCourierAddress && address.trim() === '') {
      setError('Напишете адрес за доставка.')
      return
    }
    if (toOffice && !cityReadyForOffices) {
      setError('Напишете населеното място, за да изберете офис.')
      return
    }
    if (toOffice && officeName.trim() === '') {
      setError('Изберете офис на куриера.')
      return
    }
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
          city: city.trim(),
          address: pickup ? '' : address.trim(),
          deliveryMethod: delivery,
          officeName,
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

  const pieces = lines.reduce((sum, line) => sum + line.quantity, 0)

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
          <input name="phone" required defaultValue={profile?.phone ?? ''} autoComplete="tel" placeholder="087, 088 или 089, или +359" />
        </label>
        <label>
          Имейл
          <input name="email" type="email" defaultValue={profile?.email ?? ''} autoComplete="email" placeholder="example@example.com" />
        </label>
        <label>
          Населено място
          <input
            name="city"
            required
            value={city}
            onChange={(event) => setCity(cyrillicCity(event.target.value))}
            autoComplete="address-level2"
            placeholder={toOffice ? 'Напиши мястото, за да се покажат офисите' : 'Населено място'}
            lang="bg"
            readOnly={pickup}
            disabled={pickup}
          />
        </label>
        <label>
          Адрес
          <textarea
            name="address"
            rows={4}
            required={toCourierAddress}
            maxLength={1000}
            value={address}
            onChange={(event) => setAddress(event.target.value)}
            autoComplete="street-address"
            placeholder={pickup ? 'Не е нужен при лично вземане' : 'Адрес за доставка'}
            readOnly={pickup}
            disabled={pickup}
          />
        </label>
        <fieldset className="fares">
          <legend>Адрес за доставка</legend>
          <label className="radio fare fare-free">
            <input type="radio" name="delivery" checked={delivery === 'ADDRESS'} onChange={choosePickup} />
            <span>Лично вземане от адрес в Ямбол</span>
            <em>безплатно</em>
          </label>
          <label className="radio fare">
            <input type="radio" name="delivery" checked={delivery === 'ECONT_ADDRESS'} onChange={() => chooseCourier('ECONT_ADDRESS')} />
            <span>До адрес с Еконт</span>
            <em>{euro(quote.econtAddress)}</em>
          </label>
          <label className="radio fare">
            <input type="radio" name="delivery" checked={delivery === 'SPEEDY_ADDRESS'} onChange={() => chooseCourier('SPEEDY_ADDRESS')} />
            <span>До адрес със Спиди</span>
            <em>{euro(quote.speedyAddress)}</em>
          </label>
          <label className="radio fare">
            <input type="radio" name="delivery" checked={delivery === 'ECONT_OFFICE'} onChange={() => chooseCourier('ECONT_OFFICE')} />
            <span>Офис на Еконт</span>
            <em>{euro(quote.econtOffice)}</em>
          </label>
          <label className="radio fare">
            <input type="radio" name="delivery" checked={delivery === 'SPEEDY_OFFICE'} onChange={() => chooseCourier('SPEEDY_OFFICE')} />
            <span>Офис на Спиди</span>
            <em>{euro(quote.speedyOffice)}</em>
          </label>
        </fieldset>
        {toOffice && (
          cityReadyForOffices ? (
            <label>
              Офис
              <select value={officeName} onChange={(event) => setOfficeName(event.target.value)} required>
                <option value="">Избери офис</option>
                {offices.map((office) => (
                  <option key={`${office.city}-${office.name}`} value={office.name}>
                    {office.address ? `${office.name} — ${office.address}` : office.name}
                  </option>
                ))}
              </select>
              {officesNote && <span className="hint">{officesNote}</span>}
            </label>
          ) : (
            <p className="hint">Напиши населеното място по-горе, за да се покажат офисите на куриера.</p>
          )
        )}
        <label>
          Бележка
          <textarea name="note" rows={3} placeholder="Алергии, час за обаждане или нещо важно" />
        </label>
        {profile && <label className="radio"><input name="saveToProfile" type="checkbox" defaultChecked /> Запази поправените данни в профила</label>}
        {error && <p className="alert">{error}</p>}
        <button className="solid" type="submit" disabled={pending || fee === null || addressMissing}>{pending ? 'Изпращане…' : 'Изпрати поръчката'}</button>
      </form>
      <aside className="summary">
        <p>{pieces === 1 ? '1 брой' : `${pieces} броя`}</p>
        <ul>
          {lines.map((line) => <li key={line.product.id}>{line.quantity} × {line.product.name}</li>)}
        </ul>
        <dl className="fare-lines">
          <div><dt>Сладки</dt><dd>{euro(total)}</dd></div>
          <div>
            <dt>{delivery && fee !== null ? FARE_NAME[delivery] : 'Доставка'}</dt>
            <dd>{fee === null ? 'избери' : fee === 0 ? 'безплатна' : euro(fee)}</dd>
          </div>
        </dl>
        <strong>{euro(fee === null ? total : total + fee)}</strong>
      </aside>
    </section>
  )
}
