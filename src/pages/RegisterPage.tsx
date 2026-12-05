import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import { useAuth } from '../auth'

export function RegisterPage() {
  const { register } = useAuth()
  const navigate = useNavigate()
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    setPending(true)
    setError('')
    try {
      await register({
        firstName: String(data.get('firstName')),
        middleName: String(data.get('middleName') || ''),
        lastName: String(data.get('lastName')),
        email: String(data.get('email')),
        password: String(data.get('password')),
        phone: String(data.get('phone')),
        city: String(data.get('city')),
        address: String(data.get('address') || ''),
      })
      navigate('/checkout')
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Регистрацията не мина.')
    } finally {
      setPending(false)
    }
  }

  return (
    <section className="wrap narrow">
      <h1>Регистрация</h1>
      <p>Телефонът може да е 089… или +359…. И двете са един и същ номер.</p>
      <form className="stack" onSubmit={onSubmit}>
        <div className="split">
          <label>Име<input name="firstName" required maxLength={80} /></label>
          <label>Презиме<input name="middleName" maxLength={80} /></label>
          <label>Фамилия<input name="lastName" required maxLength={80} /></label>
        </div>
        <label>Имейл<input name="email" type="email" required autoComplete="email" /></label>
        <label>Парола<input name="password" type="password" required minLength={8} autoComplete="new-password" /></label>
        <div className="split">
          <label>Телефон<input name="phone" required placeholder="0898410034" /></label>
          <label>Град или село<input name="city" required /></label>
        </div>
        <label>Адрес<input name="address" placeholder="по желание, за следващата поръчка" /></label>
        {error && <p className="alert">{error}</p>}
        <button className="solid" type="submit" disabled={pending}>{pending ? 'Записване…' : 'Създай профил'}</button>
      </form>
      <p className="hint">Имаш профил? <Link to="/login">Вход</Link></p>
    </section>
  )
}
