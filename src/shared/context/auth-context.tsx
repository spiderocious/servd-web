import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { apiClient } from '@shared/services/api-client'
import { tokenStore } from '@shared/services/token-store'
import { EP } from '@shared/constants/endpoints'
import { decodeAudience } from '@shared/types/auth'
import type { AuthAudience, AuthTokens, AuthUser } from '@shared/types/auth'

interface AuthContextValue {
  user: AuthUser | null
  audience: AuthAudience | null
  /** True while the initial /auth/me (session restore from a persisted refresh token) is in flight. */
  loading: boolean
  login(tokens: AuthTokens, user: AuthUser): void
  logout(): void
}

const AuthContext = createContext<AuthContextValue>({
  user: null,
  audience: null,
  loading: true,
  login: () => {},
  logout: () => {},
})

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null)
  const [audience, setAudience] = useState<AuthAudience | null>(null)
  const [loading, setLoading] = useState(true)

  const login = useCallback((tokens: AuthTokens, nextUser: AuthUser) => {
    tokenStore.setTokens(tokens)
    setUser(nextUser)
    setAudience(decodeAudience(tokens.accessToken))
  }, [])

  const logout = useCallback(() => {
    apiClient.post(EP.AUTH_LOGOUT, {}).catch(() => {
      // Best-effort — the session is cleared client-side regardless of whether the server call lands.
    })
    tokenStore.clear()
    setUser(null)
    setAudience(null)
  }, [])

  useEffect(() => {
    // Session restore: a refresh token survived a reload, but there's no access token in memory
    // yet. apiClient's 401 handling only refreshes on a failed call, so make one deliberately.
    if (!tokenStore.getRefreshToken()) {
      setLoading(false)
      return
    }
    apiClient
      .get<AuthUser>(EP.AUTH_ME)
      .then((me) => {
        const token = tokenStore.getAccessToken()
        setUser(me)
        setAudience(token ? decodeAudience(token) : null)
      })
      .catch(() => {
        tokenStore.clear()
      })
      .finally(() => setLoading(false))
  }, [])

  // Any 401-triggered refresh failure inside api-client calls tokenStore.clear() directly; mirror
  // that into component state via the store's subscribe hook so a stale `user` doesn't linger.
  useEffect(() => {
    return tokenStore.subscribe(() => {
      if (!tokenStore.getAccessToken()) {
        setUser((prev) => (prev ? null : prev))
        setAudience((prev) => (prev ? null : prev))
      }
    })
  }, [])

  return (
    <AuthContext.Provider value={{ user, audience, loading, login, logout }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  return useContext(AuthContext)
}
