import { ENV } from '@shared/config/env'
import { ApiError } from '@shared/types/api-error'
import type { ApiEnvelope } from '@shared/types/api-envelope'
import { EP } from '@shared/constants/endpoints'
import { tokenStore } from './token-store'
import type { AuthTokens } from '@shared/types/auth'

type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'

interface RequestOptions {
  /** Sets Idempotency-Key. Required by the caller for charge/cash/refund/payout mutations — a
   * fresh UUID per action, reused only on a genuine retry of that same action. */
  idempotencyKey?: string
  /** Skip the Authorization header and the 401-refresh-retry dance (public/guest routes). */
  skipAuth?: boolean
}

let refreshing: Promise<boolean> | null = null

async function doRefresh(): Promise<boolean> {
  const refreshToken = tokenStore.getRefreshToken()
  if (!refreshToken) return false
  try {
    const res = await fetch(`${ENV.API_BASE_URL}/api/v1${EP.AUTH_REFRESH}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken }),
    })
    // POST /auth/refresh's envelope wraps { tokens, user } just like signup/login, NOT a bare
    // { accessToken } — confirmed live. It also rotates the refresh token on every use, so the new
    // one must be persisted too, or the next refresh attempt fails with a stale/already-used token.
    const envelope = (await res.json().catch(() => null)) as ApiEnvelope<{ tokens: AuthTokens }> | null
    if (!res.ok || !envelope?.ok || !envelope.data) return false
    tokenStore.setTokens(envelope.data.tokens)
    return true
  } catch {
    return false
  }
}

async function request<T>(
  method: HttpMethod,
  path: string,
  body: unknown,
  options: RequestOptions,
  isRetry = false,
): Promise<T> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' }
  if (!options.skipAuth) {
    const token = tokenStore.getAccessToken()
    if (token) headers['Authorization'] = `Bearer ${token}`
  }
  if (options.idempotencyKey) headers['Idempotency-Key'] = options.idempotencyKey

  const response = await fetch(`${ENV.API_BASE_URL}/api/v1${path}`, {
    method,
    credentials: 'include',
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  })

  const envelope = (await response.json().catch(() => null)) as ApiEnvelope<T> | null

  if (!envelope) {
    throw new ApiError({
      status: response.status,
      code: 'SV-REQ-ERR-0500',
      message: 'The server returned an unreadable response.',
      severity: 'server-fault',
    })
  }

  if (envelope.ok) {
    if (envelope.trace_id) console.debug(`[api] ${method} ${path} ok trace_id=${envelope.trace_id}`)
    return envelope.data as T
  }

  console.debug(`[api] ${method} ${path} failed code=${envelope.code} trace_id=${envelope.trace_id}`)

  const isUnauthorized = envelope.code === 'SV-AUTH-ERR-0001'
  if (isUnauthorized && !options.skipAuth && !isRetry) {
    refreshing ??= doRefresh().finally(() => {
      refreshing = null
    })
    const refreshed = await refreshing
    if (refreshed) {
      return request<T>(method, path, body, options, true)
    }
    tokenStore.clear()
  }

  throw new ApiError({
    status: response.status,
    code: envelope.code,
    message: envelope.message,
    severity: envelope.severity,
    fields: envelope.fields,
    traceId: envelope.trace_id,
  })
}

export const apiClient = {
  get: <T>(path: string, options: RequestOptions = {}) => request<T>('GET', path, undefined, options),
  post: <T>(path: string, body: unknown, options: RequestOptions = {}) =>
    request<T>('POST', path, body, options),
  put: <T>(path: string, body: unknown, options: RequestOptions = {}) =>
    request<T>('PUT', path, body, options),
  patch: <T>(path: string, body: unknown, options: RequestOptions = {}) =>
    request<T>('PATCH', path, body, options),
  delete: <T>(path: string, options: RequestOptions = {}) =>
    request<T>('DELETE', path, undefined, options),
}
