import { useEffect, useState } from 'react'
import { NavLink, useLocation } from 'react-router'
import { useAuth } from '../auth'
import { useCart } from '../cart'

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
        <span>Сладките</span>
        <strong>на Ани</strong>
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
          <NavLink to="/cart">
            Количка
            {count > 0 && <em>{count}</em>}
          </NavLink>
        )}
        {profile && shopper && <NavLink to="/orders">Поръчки</NavLink>}
        {profile?.role === 'ADMIN' && <NavLink to="/admin" end>Админ</NavLink>}
        {profile?.role === 'ADMIN' && <NavLink className="solid" to="/admin/products">Нов продукт</NavLink>}
        {profile
          ? <button type="button" className="text" onClick={() => { setOpen(false); void logout() }}>Изход</button>
          : <NavLink to="/login">Вход</NavLink>}
      </nav>
    </header>
  )
}
