import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import { useAuth } from '../auth'

function acceptableEmail(value: string) {
  const at = value.indexOf('@')
  const dot = value.lastIndexOf('.')
  return at > 0 && dot > at + 1 && dot < value.length - 1 && !value.includes(' ')
}

export function RegisterPage() {
  const { register } = useAuth()
  const navigate = useNavigate()
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const email = String(data.get('email') ?? '').trim()
    const password = String(data.get('password') ?? '')
    if (!String(data.get('firstName') ?? '').trim() || !String(data.get('lastName') ?? '').trim()) {
      setError('Напиши име и фамилия.')
      return
    }
    if (!acceptableEmail(email)) {
      setError('Напиши валиден имейл.')
      return
    }
    if (password.length < 6) {
      setError('Паролата трябва да е поне 6 символа.')
      return
    }
    if (!String(data.get('phone') ?? '').trim()) {
      setError('Напиши телефон.')
      return
    }
    setPending(true)
    setError('')
    try {
      await register({
        firstName: String(data.get('firstName')),
        lastName: String(data.get('lastName')),
        email,
        password: String(data.get('password')),
        phone: String(data.get('phone')),
        city: String(data.get('city')),
        address: String(data.get('address') || ''),
      })
      navigate('/')
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Регистрацията не мина.')
    } finally {
      setPending(false)
    }
  }

  return (
    <section className="wrap narrow shop">
      <p className="eyebrow">Профил</p>
      <h1>Регистрация</h1>
      <form className="stack" noValidate onSubmit={onSubmit}>
        <div className="split">
          <label>
            Име
            <input name="firstName" required maxLength={80} autoComplete="given-name" placeholder="Първо име" />
          </label>
          <label>
            Фамилия
            <input name="lastName" required maxLength={80} autoComplete="family-name" placeholder="Фамилия" />
          </label>
        </div>
        <label>
          Имейл
          <input name="email" type="email" required autoComplete="email" placeholder="example@example.com" />
        </label>
        <label>
          Парола
          <input name="password" type="password" required minLength={6} autoComplete="new-password" />
        </label>
        <label>
          Телефон
          <input name="phone" required autoComplete="tel" placeholder="087, 088 или 089, или +359" />
        </label>
        <label>
          Населено място
          <input name="city" maxLength={120} autoComplete="address-level2" placeholder="Населено място" />
        </label>
        <label>
          Адрес
          <textarea name="address" rows={4} maxLength={1000} autoComplete="street-address" placeholder="Адрес за доставка" />
        </label>
        {error && <p className="alert">{error}</p>}
        <button className="solid" type="submit" disabled={pending}>{pending ? 'Записване…' : 'Създай профил'}</button>
      </form>
      <p className="hint">Имаш профил? <Link to="/login">Вход</Link></p>
    </section>
  )
}
