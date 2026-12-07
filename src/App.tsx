import type { ReactNode } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router'
import { useAuth } from './auth'
import { Header } from './components/Header'
import { AdminPage } from './pages/AdminPage'
import { CartPage } from './pages/CartPage'
import { ContactsPage } from './pages/ContactsPage'
import { CheckoutPage } from './pages/CheckoutPage'
import { HomePage } from './pages/HomePage'
import { LoginPage } from './pages/LoginPage'
import { OrdersPage } from './pages/OrdersPage'
import { NewProductPage } from './pages/NewProductPage'
import { ProductPage } from './pages/ProductPage'
import { RegisterPage } from './pages/RegisterPage'

function ShopperOnly({ children }: { children: ReactNode }) {
  const { profile } = useAuth()
  if (profile?.role === 'ADMIN') {
    return <Navigate to="/admin" replace />
  }
  return children
}

function CustomerOnly({ children }: { children: ReactNode }) {
  const { profile } = useAuth()
  if (!profile) {
    return <Navigate to="/login" replace />
  }
  if (profile.role === 'ADMIN') {
    return <Navigate to="/admin" replace />
  }
  return children
}

function AdminOnly({ children }: { children: ReactNode }) {
  const { profile } = useAuth()
  if (!profile) {
    return <Navigate to="/login" replace />
  }
  if (profile.role !== 'ADMIN') {
    return <Navigate to="/" replace />
  }
  return children
}

export default function App() {
  return (
    <BrowserRouter>
      <Header />
      <main>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/contacts" element={<ContactsPage />} />
          <Route path="/products/:id" element={<ProductPage />} />
          <Route path="/cart" element={<ShopperOnly><CartPage /></ShopperOnly>} />
          <Route path="/checkout" element={<ShopperOnly><CheckoutPage /></ShopperOnly>} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/orders" element={<CustomerOnly><OrdersPage /></CustomerOnly>} />
          <Route path="/admin" element={<AdminOnly><AdminPage /></AdminOnly>} />
          <Route path="/admin/products" element={<AdminOnly><NewProductPage /></AdminOnly>} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </BrowserRouter>
  )
}
