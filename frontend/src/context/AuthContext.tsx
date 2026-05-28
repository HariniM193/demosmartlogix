import { createContext, useContext, useState, useCallback } from 'react'

interface AuthUser { username?: string; name?: string; role: string; token?: string; id?: number; userId?: number; [key: string]: any }
interface AuthContextValue {
  token: string | null
  user: AuthUser | null
  login: (jwtToken: string, userData: AuthUser) => void
  logout: () => void
  isAuthenticated: boolean
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [token, setToken] = useState<string | null>(() => localStorage.getItem('sl_token'))
  const [user, setUser] = useState<AuthUser | null>(() => {
    try {
      const raw = localStorage.getItem('sl_user')
      return raw ? JSON.parse(raw) : null
    } catch {
      return null
    }
  })

  const login = useCallback((jwtToken: string, userData: AuthUser) => {
    localStorage.setItem('sl_token', jwtToken)
    localStorage.setItem('sl_user', JSON.stringify(userData))
    setToken(jwtToken)
    setUser(userData)
  }, [])

  const logout = useCallback(() => {
    localStorage.removeItem('sl_token')
    localStorage.removeItem('sl_user')
    setToken(null)
    setUser(null)
  }, [])

  return (
    <AuthContext.Provider value={{ token, user, login, logout, isAuthenticated: !!token }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = (): AuthContextValue => {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be inside AuthProvider')
  return ctx
}
