import type { ApiSeverity } from './api-envelope'

/**
 * Thrown by apiClient on any `ok: false` envelope, or a transport-level failure (network error,
 * non-JSON response). Carries the backend's stable `SV-…` code — branch on `code`, not HTTP status
 * (a 422 can mean five different things; the code says which). See CODES.md for the registry.
 */
export class ApiError extends Error {
  readonly status: number
  readonly code: string
  readonly severity?: ApiSeverity
  readonly fields?: Record<string, string>
  readonly traceId?: string

  constructor(options: {
    status: number
    code: string
    message: string
    severity?: ApiSeverity
    fields?: Record<string, string>
    traceId?: string
  }) {
    super(options.message)
    this.name = 'ApiError'
    this.status = options.status
    this.code = options.code
    this.severity = options.severity
    this.fields = options.fields
    this.traceId = options.traceId
  }

  isUnauthorized(): boolean { return this.code === 'SV-AUTH-ERR-0001' }
  isForbidden(): boolean { return this.severity === 'forbidden' }
  isNotFound(): boolean { return this.severity === 'not-found' }
  isValidation(): boolean { return this.severity === 'body-validation' }
  isRateLimited(): boolean { return this.severity === 'rate-limited' }
  isServerError(): boolean { return this.severity === 'server-fault' || this.status >= 500 }
}
