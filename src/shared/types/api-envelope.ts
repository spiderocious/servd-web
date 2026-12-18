/** Every backend response (success or failure) is this shape. See CODES.md for the full registry. */
export interface ApiEnvelope<T> {
  ok: boolean
  code: string
  message: string
  data?: T
  severity?: ApiSeverity
  fields?: Record<string, string>
  trace_id: string
}

/**
 * CODES.md documents these bands in PascalCase (OK, BodyValidation, NotFound, …), but the backend
 * actually serializes them lowercase-kebab-case on the wire (confirmed by hitting the live API —
 * see flagged.md FLAG-06). Trust the wire format here, not the doc.
 */
export type ApiSeverity =
  | 'ok'
  | 'body-validation'
  | 'auth'
  | 'forbidden'
  | 'not-found'
  | 'conflict'
  | 'business-rule'
  | 'rate-limited'
  | 'upstream'
  | 'server-fault'
