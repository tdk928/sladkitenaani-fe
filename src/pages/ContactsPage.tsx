import { useEffect, useState } from 'react'
import { api } from '../api'

export function ContactsPage() {
  const [phone, setPhone] = useState('')

  useEffect(() => {
    api<{ phone: string }>('/api/shop').then(shop => setPhone(shop.phone))
  }, [])

  return (
    <section className="wrap narrow">
      <div className="glass-panel">
        <h1>Контакти</h1>
        <p>Свържете се с нас 🍪</p>
        <p>
          Ако желаете да се свържете с нас, можете да го направите на телефон{' '}
          {phone ? <a className="shop-phone" href={`tel:${phone}`}>{phone}</a> : '…'}.
        </p>
        <p>
          За въпроси относно цени, срокове за изпълнение, наличности или персонални поръчки, ще се
          радваме да поговорим с вас!
        </p>
        <p>
          Изработваме сладки изделия по индивидуална заявка за различни поводи – сватби, кръщенета,
          рождени дни, корпоративни събития и други специални моменти.
        </p>
        <p>
          Свържете се с нас, за да обсъдим вашите идеи и да създадем нещо сладко и специално за вашия
          повод!
        </p>
        <p>Очакваме ви! ❤️</p>
      </div>
    </section>
  )
}
