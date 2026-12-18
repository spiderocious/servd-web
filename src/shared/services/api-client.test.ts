import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { apiClient } from './api-client'
import { tokenStore } from './token-store'
import { ApiError } from '@shared/types/api-error'

function envelope(overrides: Record<string, unknown> = {}) {
  return { ok: true, code: 'SV-REQ-OK-0001', message: 'OK', data: { hello: 'world' }, trace_id: 't-1', ...overrides }
}

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })
}

describe('apiClient', () => {
  beforeEach(() => {
    tokenStore.clear()
    vi.restoreAllMocks()
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('parses a success envelope and returns only `data`', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(jsonResponse(envelope())))
    const result = await apiClient.get<{ hello: string }>('/anything')
    expect(result).toEqual({ hello: 'world' })
  })

  it('throws an ApiError carrying the code/severity/fields/trace_id on a failure envelope', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        jsonResponse(
          {
            ok: false,
            code: 'SV-REQ-ERR-0002',
            message: 'Validation failed.',
            severity: 'body-validation',
            fields: { 'contact.email': 'invalid' },
            trace_id: 't-2',
          },
          422,
        ),
      ),
    )
    await expect(apiClient.post('/anything', {})).rejects.toMatchObject({
      code: 'SV-REQ-ERR-0002',
      severity: 'body-validation',
      fields: { 'contact.email': 'invalid' },
      traceId: 't-2',
    })
  })

  it('attaches Authorization when an access token is present', async () => {
    tokenStore.setTokens({
      accessToken: 'abc123',
      refreshToken: 'refresh1',
      accessExpiresAt: '',
      refreshExpiresAt: '',
    })
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse(envelope()))
    vi.stubGlobal('fetch', fetchMock)

    await apiClient.get('/owner/tables')

    const [, init] = fetchMock.mock.calls[0]
    expect((init.headers as Record<string, string>)['Authorization']).toBe('Bearer abc123')
  })

  it('omits Authorization when skipAuth is set, even with a token present', async () => {
    tokenStore.setTokens({
      accessToken: 'abc123',
      refreshToken: 'refresh1',
      accessExpiresAt: '',
      refreshExpiresAt: '',
    })
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse(envelope()))
    vi.stubGlobal('fetch', fetchMock)

    await apiClient.get('/menu/table-token', { skipAuth: true })

    const [, init] = fetchMock.mock.calls[0]
    expect((init.headers as Record<string, string>)['Authorization']).toBeUndefined()
  })

  it('sets Idempotency-Key when provided', async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse(envelope()))
    vi.stubGlobal('fetch', fetchMock)

    await apiClient.post('/staff/payments/charge', {}, { idempotencyKey: 'key-123' })

    const [, init] = fetchMock.mock.calls[0]
    expect((init.headers as Record<string, string>)['Idempotency-Key']).toBe('key-123')
  })

  it('on a 401 SV-AUTH-ERR-0001, refreshes once and retries the original request', async () => {
    tokenStore.setTokens({
      accessToken: 'expired',
      refreshToken: 'refresh1',
      accessExpiresAt: '',
      refreshExpiresAt: '',
    })

    const fetchMock = vi
      .fn()
      // 1. original request -> 401
      .mockResolvedValueOnce(
        jsonResponse(
          { ok: false, code: 'SV-AUTH-ERR-0001', message: 'Please sign in to continue.', severity: 'auth', trace_id: 't-3' },
          401,
        ),
      )
      // 2. refresh call -> succeeds; the real envelope wraps { tokens, user }, not a bare
      //    { accessToken } (confirmed live against the backend — see the comment in doRefresh).
      .mockResolvedValueOnce(
        jsonResponse(
          envelope({
            data: {
              tokens: {
                accessToken: 'fresh-token',
                refreshToken: 'fresh-refresh-token',
                accessExpiresAt: '',
                refreshExpiresAt: '',
              },
            },
          }),
        ),
      )
      // 3. retried original request -> succeeds
      .mockResolvedValueOnce(jsonResponse(envelope({ data: { hello: 'retried' } })))

    vi.stubGlobal('fetch', fetchMock)

    const result = await apiClient.get<{ hello: string }>('/owner/tables')

    expect(result).toEqual({ hello: 'retried' })
    expect(fetchMock).toHaveBeenCalledTimes(3)
    expect(tokenStore.getAccessToken()).toBe('fresh-token')
    expect(tokenStore.getRefreshToken()).toBe('fresh-refresh-token')
  })

  it('clears the session when refresh also fails after a 401', async () => {
    tokenStore.setTokens({
      accessToken: 'expired',
      refreshToken: 'bad-refresh',
      accessExpiresAt: '',
      refreshExpiresAt: '',
    })

    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        jsonResponse(
          { ok: false, code: 'SV-AUTH-ERR-0001', message: 'Please sign in to continue.', severity: 'auth', trace_id: 't-4' },
          401,
        ),
      )
      .mockResolvedValueOnce(
        jsonResponse(
          { ok: false, code: 'SV-AUTH-ERR-0104', message: 'Your session has expired.', severity: 'auth', trace_id: 't-5' },
          401,
        ),
      )

    vi.stubGlobal('fetch', fetchMock)

    await expect(apiClient.get('/owner/tables')).rejects.toBeInstanceOf(ApiError)
    expect(tokenStore.getAccessToken()).toBeNull()
    expect(tokenStore.getRefreshToken()).toBeNull()
  })

  it('does not attempt a refresh loop for skipAuth routes even on a 401', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      jsonResponse(
        { ok: false, code: 'SV-AUTH-ERR-0001', message: 'Please sign in to continue.', severity: 'auth', trace_id: 't-6' },
        401,
      ),
    )
    vi.stubGlobal('fetch', fetchMock)

    await expect(apiClient.get('/menu/table-token', { skipAuth: true })).rejects.toBeInstanceOf(ApiError)
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it('throws a server-fault ApiError when the response body is not valid JSON', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(new Response('not json', { status: 200 })),
    )
    await expect(apiClient.get('/anything')).rejects.toMatchObject({ code: 'SV-REQ-ERR-0500' })
  })
})
