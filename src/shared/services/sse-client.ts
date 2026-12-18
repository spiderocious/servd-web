import { ENV } from '@shared/config/env'
import { EP } from '@shared/constants/endpoints'
import { tokenStore } from './token-store'

/**
 * GET /stream now accepts auth via either the `Authorization` header or a `?token=<access>` query
 * param (header wins) — the query-param option was added in flagged.md FLAG-07 round 2 to unblock
 * a plain `EventSource`, which can't set custom headers. This client predates that and stays on the
 * header-based approach: a streaming `fetch()` with the header, parsing the
 * `event: \ndata: \n\n` wire format by hand. That's still the preferred path (no token in the URL,
 * so nothing to leak into logs) — switch to `EventSource` + `?token=` only if a simpler client
 * without streaming-fetch support needs this later.
 */

type SseHandler = (data: unknown) => void

class SseClient {
  private controller: AbortController | null = null
  private handlers = new Map<string, Set<SseHandler>>()
  private lastEventId: string | null = null
  private reconnectAttempt = 0
  private stopped = false

  subscribe(event: string, handler: SseHandler): () => void {
    if (!this.handlers.has(event)) this.handlers.set(event, new Set())
    this.handlers.get(event)!.add(handler)
    if (!this.controller) this.connect()
    return () => {
      this.handlers.get(event)?.delete(handler)
    }
  }

  stop() {
    this.stopped = true
    this.controller?.abort()
    this.controller = null
  }

  /** Called when a token appears (fresh login, or a refresh completed) — (re)connects only if
   * there's an active subscriber waiting and no connection already in flight. */
  restartIfSubscribed() {
    if (this.handlers.size > 0 && !this.controller) this.connect()
  }

  private async connect() {
    this.stopped = false
    this.controller = new AbortController()
    const token = tokenStore.getAccessToken()
    if (!token) return // no session yet; a subscriber arriving after login re-triggers via subscribe()

    try {
      const headers: Record<string, string> = {
        Authorization: `Bearer ${token}`,
        Accept: 'text/event-stream',
      }
      if (this.lastEventId) headers['Last-Event-ID'] = this.lastEventId

      const res = await fetch(`${ENV.API_BASE_URL}/api/v1${EP.STREAM}`, {
        headers,
        signal: this.controller.signal,
      })
      if (!res.ok || !res.body) throw new Error(`SSE connect failed: ${res.status}`)

      this.reconnectAttempt = 0
      const reader = res.body.getReader()
      const decoder = new TextDecoder()
      let buffer = ''

      while (!this.stopped) {
        const { done, value } = await reader.read()
        if (done) break
        buffer += decoder.decode(value, { stream: true })

        let sepIndex: number
        while ((sepIndex = buffer.indexOf('\n\n')) !== -1) {
          const rawEvent = buffer.slice(0, sepIndex)
          buffer = buffer.slice(sepIndex + 2)
          this.dispatch(rawEvent)
        }
      }
    } catch {
      // fall through to reconnect below unless we were deliberately stopped
    }

    this.controller = null
    if (!this.stopped) this.scheduleReconnect()
  }

  private dispatch(rawEvent: string) {
    let eventName = 'message'
    let data = ''
    for (const line of rawEvent.split('\n')) {
      if (line.startsWith('id:')) this.lastEventId = line.slice(3).trim()
      else if (line.startsWith('event:')) eventName = line.slice(6).trim()
      else if (line.startsWith('data:')) data += line.slice(5).trim()
    }
    if (!data) return
    let parsed: unknown
    try {
      parsed = JSON.parse(data)
    } catch {
      parsed = data
    }
    this.handlers.get(eventName)?.forEach((h) => h(parsed))
  }

  private scheduleReconnect() {
    this.reconnectAttempt += 1
    const delay = Math.min(1000 * 2 ** this.reconnectAttempt, 30_000)
    setTimeout(() => {
      if (!this.stopped && this.handlers.size > 0) this.connect()
    }, delay)
  }
}

export const sseClient = new SseClient()

tokenStore.subscribe(() => {
  if (tokenStore.getAccessToken()) {
    sseClient.restartIfSubscribed()
  } else {
    sseClient.stop()
  }
})
