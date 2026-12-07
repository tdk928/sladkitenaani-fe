import { useRef, useState } from 'react'
import type { AnimationEvent, FormEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import { useAuth } from '../auth'

type Field = 'email' | 'password'

function acceptableEmail(value: string) {
  const at = value.indexOf('@')
  const dot = value.lastIndexOf('.')
  return at > 0 && dot > at + 1 && dot < value.length - 1 && !value.includes(' ')
}

export function LoginPage() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const typed = useRef({ email: false, password: false })

  function onBefore(field: Field, event: FormEvent<HTMLInputElement>) {
    const native = event.nativeEvent as InputEvent
    if (native.inputType === 'insertReplacementText' && typed.current[field]) {
      event.preventDefault()
    }
  }

  function onInput(field: Field, event: FormEvent<HTMLInputElement>, current: string, setValue: (next: string) => void) {
    const native = event.nativeEvent as InputEvent
    const replacement = native.inputType === 'insertReplacementText'
    if (replacement && typed.current[field]) {
      event.currentTarget.value = current
      return
    }
    if (!replacement) {
      typed.current[field] = true
    }
    setValue(event.currentTarget.value)
  }

  function onAutoFill(field: Field, event: AnimationEvent<HTMLInputElement>, current: string, setValue: (next: string) => void) {
    if (event.animationName !== 'onAutoFillStart') {
      return
    }
    if (typed.current[field]) {
      event.currentTarget.value = current
      return
    }
    setValue(event.currentTarget.value)
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const emailField = form.elements.namedItem('account') as HTMLInputElement
    const passwordField = form.elements.namedItem('passcode') as HTMLInputElement
    const emailToSend = (typed.current.email ? email : emailField.value).trim()
    const passwordToSend = typed.current.password ? password : passwordField.value
    if (!acceptableEmail(emailToSend)) {
      setError('Напиши валиден имейл.')
      return
    }
    if (passwordToSend.length < 6) {
      setError('Паролата трябва да е поне 6 символа.')
      return
    }
    setPending(true)
    setError('')
    try {
      const next = await login(emailToSend, passwordToSend)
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
      <form className="stack login-form" autoComplete="off" noValidate onSubmit={onSubmit}>
        <div className="autofill-decoy" aria-hidden="true">
          <input type="text" name="username" autoComplete="username" tabIndex={-1} />
          <input type="password" name="password" autoComplete="current-password" tabIndex={-1} />
        </div>
        <label>
          Имейл
          <input
            name="account"
            type="email"
            required
            inputMode="email"
            autoComplete="off"
            value={email}
            onBeforeInput={(event) => onBefore('email', event)}
            onInput={(event) => onInput('email', event, email, setEmail)}
            onAnimationStart={(event) => onAutoFill('email', event, email, setEmail)}
          />
        </label>
        <label>
          Парола
          <input
            name="passcode"
            type="password"
            required
            minLength={6}
            autoComplete="off"
            value={password}
            onBeforeInput={(event) => onBefore('password', event)}
            onInput={(event) => onInput('password', event, password, setPassword)}
            onAnimationStart={(event) => onAutoFill('password', event, password, setPassword)}
          />
        </label>
        {error && <p className="alert">{error}</p>}
        <button className="solid" type="submit" disabled={pending}>{pending ? 'Влизане…' : 'Влез'}</button>
      </form>
      <p className="hint">Нямаш профил? <Link to="/register">Регистрация</Link></p>
    </section>
  )
}
