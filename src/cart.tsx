import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import type { Product } from './types'

export type CartLine = {
  product: Product
  quantity: number
}

type CartValue = {
  lines: CartLine[]
  count: number
  total: number
  add: (product: Product) => void
  setQuantity: (productId: string, quantity: number) => void
  clear: () => void
}

const KEY = 'sladkitenaani.cart'
const CartContext = createContext<CartValue | null>(null)

function storedLines(): CartLine[] {
  const raw = localStorage.getItem(KEY)
  if (!raw) {
    return []
  }
  try {
    const parsed = JSON.parse(raw) as CartLine[]
    return Array.isArray(parsed) ? parsed.filter((line) => line.quantity > 0 && line.product?.id) : []
  } catch {
    return []
  }
}

export function CartProvider({ children }: { children: ReactNode }) {
  const [lines, setLines] = useState<CartLine[]>(storedLines)

  useEffect(() => {
    localStorage.setItem(KEY, JSON.stringify(lines))
  }, [lines])

  const value = useMemo<CartValue>(() => ({
    lines,
    count: lines.reduce((sum, line) => sum + line.quantity, 0),
    total: lines.reduce((sum, line) => sum + line.product.price * line.quantity, 0),
    add(product) {
      setLines((current) => {
        const existing = current.find((line) => line.product.id === product.id)
        if (!existing) {
          return [...current, { product, quantity: 1 }]
        }
        return current.map((line) => line.product.id === product.id
          ? { ...line, quantity: Math.min(99, line.quantity + 1) }
          : line)
      })
    },
    setQuantity(productId, quantity) {
      setLines((current) => quantity <= 0
        ? current.filter((line) => line.product.id !== productId)
        : current.map((line) => line.product.id === productId ? { ...line, quantity: Math.min(99, quantity) } : line))
    },
    clear() {
      setLines([])
    },
  }), [lines])

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}

export function useCart() {
  const value = useContext(CartContext)
  if (!value) {
    throw new Error('CartProvider is missing')
  }
  return value
}
