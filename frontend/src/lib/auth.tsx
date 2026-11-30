import { useQueryClient } from '@tanstack/react-query'
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { api, onUnauthorized, type User } from './api'

interface AuthContextValue {
  user: User | null
  ready: boolean
  login: (email: string, password: string) => Promise<void>
  register: (name: string, email: string, password: string) => Promise<void>
  logout: () => Promise<void>
  setUser: (user: User | null) => void
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient()
  const [user, setUser] = useState<User | null>(null)
  const [ready, setReady] = useState(false)

  // Establish the CSRF cookie, then verify the real session with /me.
  // Never trust a cached frontend user as proof of authentication.
  useEffect(() => {
    let active = true

    async function resolveSession(): Promise<void> {
      try {
        await api.bootstrap()
        const response = await api.me()
        if (active) setUser(response.data)
      } catch {
        if (active) setUser(null)
      } finally {
        if (active) setReady(true)
      }
    }

    void resolveSession()

    return () => {
      active = false
    }
  }, [])

  // Any protected request that returns 401 invalidates the local session so
  // ProtectedRoute immediately shows the login screen instead of stale UI.
  useEffect(
    () =>
      onUnauthorized(() => {
        queryClient.clear()
        setUser(null)
      }),
    [queryClient],
  )

  const login = useCallback(
    async (email: string, password: string) => {
      await api.login(email, password)
      const verified = await api.me()
      queryClient.clear()
      setUser(verified.data)
    },
    [queryClient],
  )

  const register = useCallback(
    async (name: string, email: string, password: string) => {
      await api.register(name, email, password)
      const verified = await api.me()
      queryClient.clear()
      setUser(verified.data)
    },
    [queryClient],
  )

  const logout = useCallback(async () => {
    try {
      await api.logout()
    } finally {
      queryClient.clear()
      setUser(null)
    }
  }, [queryClient])

  const value = useMemo(
    () => ({ user, ready, login, register, logout, setUser }),
    [user, ready, login, register, logout],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used within AuthProvider')
  return context
}
