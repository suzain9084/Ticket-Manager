import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { toast } from 'sonner'
import { api, ApiError, getStoredToken, setStoredToken } from './api'
import type { PublicUser, UserRole } from './types'

interface AuthContextValue {
  user: PublicUser | null
  loading: boolean
  login: (username: string, password: string) => Promise<void>
  register: (name: string, username: string, password: string, role: UserRole) => Promise<void>
  logout: () => void
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<PublicUser | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const token = getStoredToken()
    if (!token) {
      setLoading(false)
      return
    }

    api
      .me()
      .then(({ user: current }) => setUser(current))
      .catch(() => {
        setStoredToken(null)
        setUser(null)
      })
      .finally(() => setLoading(false))
  }, [])

  const login = useCallback(async (username: string, password: string) => {
    const result = await api.login({ username, password })
    setStoredToken(result.token)
    setUser(result.user)
    toast.success(`Welcome back, ${result.user.name}`)
  }, [])

  const register = useCallback(
    async (name: string, username: string, password: string, role: UserRole) => {
      const result = await api.register({ name, username, password, role })
      setStoredToken(result.token)
      setUser(result.user)
      toast.success(
        result.user.role === 'agent'
          ? 'Agent account created. The queue is ready.'
          : 'Account created. Your desk is ready.',
      )
    },
    [],
  )

  const logout = useCallback(() => {
    setStoredToken(null)
    setUser(null)
    toast.success('Signed out')
  }, [])

  const value = useMemo(
    () => ({ user, loading, login, register, logout }),
    [user, loading, login, register, logout],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider')
  }
  return context
}

export function errorMessage(error: unknown): string {
  if (error instanceof ApiError) return error.message
  if (error instanceof Error) return error.message
  return 'Something went wrong'
}
