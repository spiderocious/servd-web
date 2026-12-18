/**
 * Holds the access token in memory only (never persisted — reduces XSS blast radius) and the
 * refresh token in localStorage (survives a reload; reasonable as a refresh-only secret since it
 * can only mint a new access token, not act directly). A plain module-level store, not a React
 * context, so the api-client (a plain module, not a component) can read/write it directly; the auth
 * context (task: auth store) wraps this for components to consume reactively.
 */

const REFRESH_KEY = 'servd.refreshToken'

let accessToken: string | null = null
let listeners: Array<() => void> = []

export const tokenStore = {
  getAccessToken(): string | null {
    return accessToken
  },
  getRefreshToken(): string | null {
    return localStorage.getItem(REFRESH_KEY)
  },
  setTokens(tokens: { accessToken: string; refreshToken: string; accessExpiresAt?: string; refreshExpiresAt?: string }) {
    accessToken = tokens.accessToken
    localStorage.setItem(REFRESH_KEY, tokens.refreshToken)
    listeners.forEach((l) => l())
  },
  setAccessToken(token: string) {
    accessToken = token
    listeners.forEach((l) => l())
  },
  clear() {
    accessToken = null
    localStorage.removeItem(REFRESH_KEY)
    listeners.forEach((l) => l())
  },
  subscribe(listener: () => void) {
    listeners.push(listener)
    return () => {
      listeners = listeners.filter((l) => l !== listener)
    }
  },
}
