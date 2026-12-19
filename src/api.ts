const TOKEN_KEY = 'sladkitenaani.token'

export function readToken() {
  return localStorage.getItem(TOKEN_KEY)
}

export function writeToken(token: string | null) {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token)
  } else {
    localStorage.removeItem(TOKEN_KEY)
  }
}

export const SESSION_EXPIRED = 'sladkitenaani:session-expired'

export function tokenExpired(token: string) {
  try {
    const payload = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')
    const { exp } = JSON.parse(atob(payload)) as { exp?: number }
    return typeof exp !== 'number' || exp * 1000 <= Date.now()
  } catch {
    return true
  }
}

function endSession() {
  writeToken(null)
  window.dispatchEvent(new Event(SESSION_EXPIRED))
}

export class ApiError extends Error {
  constructor(message: string) {
    super(message)
  }
}

export async function api<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers)
  if (typeof init.body === 'string' && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json')
  }
  let token = readToken()
  const freshLogin = path === '/api/auth/login' || path === '/api/auth/register'
  if (token && !freshLogin && tokenExpired(token)) {
    endSession()
    token = null
  }
  const sendsToken = Boolean(token) && !freshLogin
  if (sendsToken) {
    headers.set('Authorization', `Bearer ${token}`)
  }
  const response = await fetch(path, { ...init, headers })
  if (response.status === 401 && sendsToken) {
    endSession()
  }
  if (response.status === 204) {
    return undefined as T
  }
  const text = await response.text()
  const body = text ? JSON.parse(text) as { detail?: string; title?: string } : {}
  if (!response.ok) {
    throw new ApiError(body.detail || body.title || 'Нещо се обърка. Опитай отново.')
  }
  return body as T
}
