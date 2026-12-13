export type Occasion = 'CHRISTMAS' | 'EASTER' | 'OTHER'

export type DeliveryMethod = 'ADDRESS' | 'ECONT_ADDRESS' | 'SPEEDY_ADDRESS' | 'ECONT_OFFICE' | 'SPEEDY_OFFICE'

export type CourierOffice = {
  name: string
  city: string
  address: string
}

export type DeliveryQuote = {
  yambol: boolean
  econtOffice: number
  econtAddress: number
  speedyOffice: number
  speedyAddress: number
}

export type OrderStatus = 'PENDING' | 'CONFIRMED' | 'PREPARING' | 'SHIPPED' | 'COMPLETED' | 'CANCELLED'

export type Product = {
  id: string
  name: string
  description: string
  price: number
  imageUrl: string
  images: string[]
  focus: number[]
  unitLabel: string
  occasion: Occasion
  ingredients: string
}

export function shopImages(product: { imageUrl: string; images?: string[] | null; focus?: number[] | null }) {
  const urls = product.images?.length ? product.images : [product.imageUrl]
  return urls.map((url, index) => ({ url, focusY: product.focus?.[index] ?? 50 }))
}

const CARD_RATIO = 3 / 4

export function cardFit(width: number, height: number): 'contain' | 'cover' {
  if (width < 1 || height < 1) {
    return 'contain'
  }
  return width / height > CARD_RATIO ? 'contain' : 'cover'
}

export type Profile = {
  id: string
  firstName: string
  lastName: string
  email: string
  phone: string
  role: 'CUSTOMER' | 'ADMIN'
}

export type OrderItem = {
  id: string
  productId: string | null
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
  deliveryFee: number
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

function chronological(value: string) {
  const match = /^(\d{2})\.(\d{2})\.(\d{4})$/.exec(value)
  return match ? `${match[3]}-${match[2]}-${match[1]}` : value
}

export function byNewest(orders: Order[]) {
  return [...orders].sort((a, b) => chronological(b.createdAt).localeCompare(chronological(a.createdAt)) || b.orderNumber.localeCompare(a.orderNumber))
}

export function cyrillicCity(value: string) {
  return value.replace(/[^\p{Script=Cyrillic}\s]/gu, '').replace(/^\s+/, '').replace(/\s{2,}/g, ' ')
}

export function isCyrillicCity(value: string) {
  return /^[\p{Script=Cyrillic}]+(?:\s+[\p{Script=Cyrillic}]+)*$/u.test(value.trim())
}

export function isYambol(city: string) {
  const key = city.trim().toLowerCase().replace(/\s+/g, ' ').replace(/^(гр\.|град|с\.|село)\s+/, '')
  return key === 'ямбол'
}

export const MINIMUM_ORDER = 10

export function euro(value: number) {
  return new Intl.NumberFormat('bg-BG', { style: 'currency', currency: 'EUR' }).format(value)
}

export function tomorrow() {
  const date = new Date()
  date.setDate(date.getDate() + 1)
  return date.toISOString().slice(0, 10)
}
