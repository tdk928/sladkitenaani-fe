import { useEffect, useState } from 'react'
import { NavLink, useLocation } from 'react-router'
import { useAuth } from '../auth'
import { useCart } from '../cart'
import { BagIcon, PlusIcon } from './Icons'

export function Header() {
  const { profile, logout } = useAuth()
  const { count } = useCart()
  const { pathname } = useLocation()
  const [open, setOpen] = useState(false)
  const shopper = profile?.role !== 'ADMIN'

  useEffect(() => {
    setOpen(false)
  }, [pathname])

  useEffect(() => {
    if (!open) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])

  return (
    <header className="top">
      <NavLink to="/" className="brand" onClick={() => setOpen(false)}>
        <svg className="brand-mark" viewBox="0 0 40 40" aria-hidden="true">
          <circle cx="20" cy="20" r="18" />
          <circle cx="14" cy="15" r="2.4" />
          <circle cx="25" cy="13.5" r="1.9" />
          <circle cx="26.5" cy="24" r="2.6" />
          <circle cx="15.5" cy="26" r="1.9" />
        </svg>
        <span className="brand-text">
          <span>Сладките</span>
          <strong>на Ани</strong>
        </span>
      </NavLink>
      <button
        type="button"
        className={shopper && count > 0 ? 'menu-toggle has-items' : 'menu-toggle'}
        aria-expanded={open}
        aria-controls="shop-menu"
        aria-label={open ? 'Затвори менюто' : 'Меню'}
        onClick={() => setOpen((value) => !value)}
      >
        <span />
        <span />
        <span />
      </button>
      <nav id="shop-menu" className={open ? 'open' : undefined}>
        <NavLink to="/" end>Начало</NavLink>
        <NavLink to="/contacts">Контакти</NavLink>
        {shopper && (
          <NavLink to="/cart" className="nav-cart">
            <BagIcon />
            Количка
            {count > 0 && <em>{count}</em>}
          </NavLink>
        )}
        {profile && shopper && <NavLink to="/orders">Поръчки</NavLink>}
        {profile?.role === 'ADMIN' && <NavLink to="/admin" end>Админ</NavLink>}
        {profile?.role === 'ADMIN' && <NavLink className="solid" to="/admin/products"><PlusIcon />Нов продукт</NavLink>}
        {profile
          ? <button type="button" className="text" onClick={() => { setOpen(false); void logout() }}>Изход</button>
          : <NavLink to="/login">Вход</NavLink>}
      </nav>
    </header>
  )
}
