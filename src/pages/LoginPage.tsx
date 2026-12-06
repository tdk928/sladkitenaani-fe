import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import { useAuth } from '../auth'

export function LoginPage() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)
  const [locked, setLocked] = useState(true)

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    setPending(true)
    setError('')
    try {
      const next = await login(String(data.get('email')), String(data.get('password')))
      navigate(next.role === 'ADMIN' ? '/admin' : '/')
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Входът не мина.')
    } finally {
      setPending(false)
    }
  }

  return (
    <section className="wrap narrow shop">
      <p className="eyebrow">Профил</p>
      <h1>Вход</h1>
      <p>С имейл и парола. Ако нямаш профил, можеш и да поръчаш като гост.</p>
      <form className="stack" autoComplete="off" onSubmit={onSubmit}>
        <label>Имейл<input name="email" type="text" required autoComplete="off" readOnly={locked} onFocus={() => setLocked(false)} /></label>
        <label>Парола<input name="password" type="password" required autoComplete="off" readOnly={locked} onFocus={() => setLocked(false)} /></label>
        {error && <p className="alert">{error}</p>}
        <button className="solid" type="submit" disabled={pending}>{pending ? 'Влизане…' : 'Влез'}</button>
      </form>
      <p className="hint">Нямаш профил? <Link to="/register">Регистрация</Link></p>
    </section>
  )
}
