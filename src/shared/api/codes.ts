import type { ApiError } from '@shared/types/api-error'
import type { ApiSeverity } from '@shared/types/api-envelope'

/** What the UI should do with an error, independent of its copy. */
export type ErrorAction = 'toast' | 'field' | 'redirect-login' | 'redirect-upgrade' | 'silent'

/** Default action per severity band — the fallback when a code has no bespoke override below. */
const DEFAULT_ACTION_BY_SEVERITY: Record<ApiSeverity, ErrorAction> = {
  ok: 'silent',
  'body-validation': 'field',
  auth: 'redirect-login',
  forbidden: 'toast',
  'not-found': 'toast',
  conflict: 'toast',
  'business-rule': 'toast',
  'rate-limited': 'toast',
  upstream: 'toast',
  'server-fault': 'toast',
}

/**
 * Bespoke overrides per `SV-…` code, for when the generic severity-band default isn't the right
 * call or the generic `message` from the envelope isn't the copy we want to show. Seed this as
 * screens are wired — only add an entry when the default genuinely isn't right; most codes don't
 * need one (the envelope's own `message` plus the severity default is enough).
 */
const CODE_OVERRIDES: Partial<Record<string, { action?: ErrorAction; message?: string }>> = {
  // Plan/feature gates should prompt an upgrade, not a bare toast.
  'SV-PLAN-ERR-0001': { action: 'redirect-upgrade' },
  'SV-SUB-ERR-0030': { action: 'redirect-upgrade' },
  'SV-SUB-ERR-0031': { action: 'redirect-upgrade', message: "You've reached this plan's limit." },
  'SV-SNAP-ERR-0010': { action: 'redirect-upgrade' },

  // Guest-facing item-not-sellable copy, less technical than the generic envelope message.
  'SV-ORD-ERR-0020': { message: 'This item just sold out.' },
  'SV-ORD-ERR-0021': { message: "That item isn't on the menu right now." },

  // SV-AUTH-ERR-0110 is reused by the backend for two different business rules (not a bug to work
  // around on this side, just a shared code): the custom-role cap on POST /owner/roles, and an
  // attempt to PATCH an owner/builtin (immutable) role. Its envelope message always reads as the
  // former ("You've reached your plan's limit for custom roles"), which is wrong on the PATCH path
  // — the role editor should never actually hit this (it hides edit controls for non-custom roles
  // already), but override the copy here in case a stale UI state lets the request through.
  'SV-AUTH-ERR-0110': { message: "This role can't be changed. Clone it into a custom role to edit a copy." },

  // Wrong/locked PIN on the waiter re-lock screen (POST /auth/pin/verify) — the user still holds a
  // valid access token, so this should stay on-screen as an inline wrong-PIN state, never redirect
  // to login like the generic auth-severity default would.
  'SV-AUTH-ERR-0105': { action: 'toast' },
  'SV-AUTH-ERR-0106': { action: 'toast' },
}

export interface ResolvedError {
  action: ErrorAction
  message: string
  fields?: Record<string, string>
  code: string
}

/** The single place UI code asks "what do I do with this error" — never branch on `error.status`
 * directly in a screen; always go through here. */
export function resolveError(error: ApiError): ResolvedError {
  const override = CODE_OVERRIDES[error.code]
  const action = override?.action ?? DEFAULT_ACTION_BY_SEVERITY[error.severity ?? 'server-fault']
  return {
    action,
    message: override?.message ?? error.message,
    fields: error.fields,
    code: error.code,
  }
}
