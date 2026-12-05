import { NavLink } from 'react-router'
import { useAuth } from '../auth'
import { useCart } from '../cart'

export function Header() {
  const { profile, logout } = useAuth()
  const { count } = useCart()

  return (
    <header className="top">
      <NavLink to="/" className="brand">
        <span>Сладките</span>
        <strong>на Ани</strong>
      </NavLink>
      <nav>
        <NavLink to="/" end>Начало</NavLink>
        {profile?.role !== 'ADMIN' && (
          <NavLink to="/cart">
            Количка
            {count > 0 && <em>{count}</em>}
          </NavLink>
        )}
        {profile && profile.role !== 'ADMIN' && <NavLink to="/orders">Поръчки</NavLink>}
        {profile?.role === 'ADMIN' && <NavLink to="/admin">Админ</NavLink>}
        {profile
          ? <button type="button" className="text" onClick={() => void logout()}>Изход</button>
          : <NavLink to="/login">Вход</NavLink>}
      </nav>
    </header>
  )
}
