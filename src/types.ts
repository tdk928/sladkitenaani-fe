export type Occasion = 'CHRISTMAS' | 'EASTER' | 'OTHER'

export type DeliveryMethod = 'ADDRESS' | 'ECONT_OFFICE' | 'SPEEDY_OFFICE'

export type OrderStatus = 'PENDING' | 'CONFIRMED' | 'PREPARING' | 'SHIPPED' | 'COMPLETED' | 'CANCELLED'

export type Product = {
  id: string
  name: string
  description: string
  price: number
  imageUrl: string
  unitLabel: string
  occasion: Occasion
  ingredients: string
}

export type Profile = {
  id: string
  firstName: string
  lastName: string
  email: string
  phone: string
  city: string | null
  address: string | null
  role: 'CUSTOMER' | 'ADMIN'
}

export type OrderItem = {
  productName: string
  unitPrice: number
  quantity: number
}

export type Order = {
  id: string
  orderNumber: string
  status: OrderStatus
  placedAsGuest: boolean
  firstName: string
  lastName: string
  phone: string
  email: string | null
  city: string
  address: string
  deliveryMethod: DeliveryMethod
  officeName: string | null
  readyOn: string
  note: string | null
  total: number
  itemCount: number
  customerCookieCount: number
  items: OrderItem[]
  createdAt: string
}

export type History = {
  totalCookies: number
  orders: Order[]
}

export const OCCASIONS: { id: Occasion; label: string }[] = [
  { id: 'CHRISTMAS', label: 'Коледа' },
  { id: 'OTHER', label: 'Други' },
]

export function ingredientWords(ingredients: string) {
  return ingredients.split(',').map((word) => word.trim()).filter((word) => word.length > 0)
}

export const STATUS_LABEL: Record<OrderStatus, string> = {
  PENDING: 'Очаква обаждане',
  CONFIRMED: 'Потвърдена',
  PREPARING: 'Приготвя се',
  SHIPPED: 'Изпратена',
  COMPLETED: 'Завършена',
  CANCELLED: 'Отказана',
}

export function byNewest(orders: Order[]) {
  return [...orders].sort((a, b) => b.createdAt.localeCompare(a.createdAt) || b.orderNumber.localeCompare(a.orderNumber))
}

export function euro(value: number) {
  return new Intl.NumberFormat('bg-BG', { style: 'currency', currency: 'EUR' }).format(value)
}

export function tomorrow() {
  const date = new Date()
  date.setDate(date.getDate() + 1)
  return date.toISOString().slice(0, 10)
}
