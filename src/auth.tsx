import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import { api, readToken, SESSION_EXPIRED, tokenExpired, writeToken } from './api'
import type { Profile } from './types'

type RegisterInput = {
  firstName: string
  lastName: string
  email: string
  password: string
  phone: string
}

type AuthValue = {
  profile: Profile | null
  register: (input: RegisterInput) => Promise<void>
  login: (email: string, password: string) => Promise<Profile>
  logout: () => Promise<void>
  updateProfile: (profile: Profile) => void
}

const PROFILE_KEY = 'sladkitenaani.profile'
const AuthContext = createContext<AuthValue | null>(null)

function storedProfile(): Profile | null {
  const raw = localStorage.getItem(PROFILE_KEY)
  const token = readToken()
  if (!raw || !token || tokenExpired(token)) {
    writeToken(null)
    localStorage.removeItem(PROFILE_KEY)
    return null
  }
  try {
    return JSON.parse(raw) as Profile
  } catch {
    return null
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [profile, setProfile] = useState<Profile | null>(storedProfile)

  useEffect(() => {
    const expire = () => {
      localStorage.removeItem(PROFILE_KEY)
      setProfile(null)
    }
    const check = () => {
      const token = readToken()
      if (localStorage.getItem(PROFILE_KEY) && (!token || tokenExpired(token))) {
        writeToken(null)
        expire()
      }
    }
    const onVisible = () => {
      if (document.visibilityState === 'visible') check()
    }
    window.addEventListener(SESSION_EXPIRED, expire)
    document.addEventListener('visibilitychange', onVisible)
    const timer = window.setInterval(check, 60_000)
    return () => {
      window.removeEventListener(SESSION_EXPIRED, expire)
      document.removeEventListener('visibilitychange', onVisible)
      window.clearInterval(timer)
    }
  }, [])

  function remember(token: string, next: Profile) {
    writeToken(token)
    localStorage.setItem(PROFILE_KEY, JSON.stringify(next))
    setProfile(next)
  }

  const value = useMemo<AuthValue>(() => ({
    profile,
    async register(input) {
      const result = await api<{ token: string; profile: Profile }>('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify(input),
      })
      remember(result.token, result.profile)
    },
    async login(email, password) {
      const result = await api<{ token: string; profile: Profile }>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      })
      remember(result.token, result.profile)
      return result.profile
    },
    async logout() {
      await api('/api/auth/logout', { method: 'POST' }).catch(() => undefined)
      writeToken(null)
      localStorage.removeItem(PROFILE_KEY)
      setProfile(null)
    },
    updateProfile(next) {
      localStorage.setItem(PROFILE_KEY, JSON.stringify(next))
      setProfile(next)
    },
  }), [profile])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const value = useContext(AuthContext)
  if (!value) {
    throw new Error('AuthProvider is missing')
  }
  return value
}
