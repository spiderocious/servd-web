import { describe, expect, it } from 'vitest'
import { resolveError } from './codes'
import { ApiError } from '@shared/types/api-error'

function makeError(overrides: Partial<ConstructorParameters<typeof ApiError>[0]> = {}) {
  return new ApiError({
    status: 422,
    code: 'SV-REQ-ERR-0002',
    message: 'Validation failed.',
    severity: 'body-validation',
    ...overrides,
  })
}

describe('resolveError', () => {
  it('defaults a validation severity to the field action', () => {
    const resolved = resolveError(makeError())
    expect(resolved.action).toBe('field')
  })

  it('defaults an auth severity to redirect-login', () => {
    const resolved = resolveError(
      makeError({ code: 'SV-AUTH-ERR-0001', severity: 'auth', message: 'Please sign in to continue.' }),
    )
    expect(resolved.action).toBe('redirect-login')
  })

  it('overrides a plan-gate code to redirect-upgrade despite its forbidden severity', () => {
    const resolved = resolveError(
      makeError({ code: 'SV-PLAN-ERR-0001', severity: 'forbidden', message: 'Feature locked.' }),
    )
    expect(resolved.action).toBe('redirect-upgrade')
  })

  it('overrides message copy for a bespoke code while keeping the severity default action', () => {
    const resolved = resolveError(
      makeError({ code: 'SV-ORD-ERR-0020', severity: 'conflict', message: 'order.item_unavailable' }),
    )
    expect(resolved.message).toBe('This item just sold out.')
    expect(resolved.action).toBe('toast')
  })

  it('falls back to server-fault default when severity is missing', () => {
    const resolved = resolveError(makeError({ code: 'SV-REQ-ERR-0500', severity: undefined }))
    expect(resolved.action).toBe('toast')
  })

  it('carries field-level validation errors through untouched', () => {
    const resolved = resolveError(makeError({ fields: { 'contact.email': 'invalid' } }))
    expect(resolved.fields).toEqual({ 'contact.email': 'invalid' })
  })
})
