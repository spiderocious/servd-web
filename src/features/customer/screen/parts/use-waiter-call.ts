import { useCallback, useEffect, useRef, useState } from 'react'
import { apiClient } from '@shared/services/api-client'
import { EP } from '@shared/constants/endpoints'
import type { CallGuestView } from '../../types/guest'

/**
 * Real waiter-call lifecycle: POST /calls/:tableToken to request, then poll
 * GET /calls/track/:id — there is no SSE for guests (GET /stream requires a staff auth token the
 * guest app never has, see notice.md), so polling is the only mechanism available here.
 *
 * The real CallGuestView only ever reports {status, estimateSeconds, takingLonger, createdAt} — no
 * accepted-waiter name, no arrival event, no response-time breakdown. The UI below derives a
 * 3-phase progression (finding / on the way / taking longer) from `status`/`takingLonger` alone;
 * "arrived"/"at your table" has no real signal to key off at all, since the backend only reaches
 * a terminal `done` when staff mark the call done — there's no distinct "waiter has physically
 * arrived" status. "done" is treated as arrived for the guest's purposes.
 */

export type WaiterPhase = 'idle' | 'finding' | 'onTheWay' | 'late' | 'arrived'

const POLL_MS = 4000

export type WaiterCall = {
  phase: WaiterPhase
  id: string | null
  reasonId: string | null
  note: string
  sentAt: Date | null
  estimateSeconds: number
  elapsedSeconds: number
  error: string | null
}

const IDLE: WaiterCall = {
  phase: 'idle',
  id: null,
  reasonId: null,
  note: '',
  sentAt: null,
  estimateSeconds: 0,
  elapsedSeconds: 0,
  error: null,
}

function phaseFor(view: CallGuestView): WaiterPhase {
  if (view.status === 'done' || view.status === 'cancelled') return 'arrived'
  if (view.takingLonger) return 'late'
  if (view.status === 'accepted') return 'onTheWay'
  return 'finding'
}

export function useWaiterCall(tableToken: string | undefined) {
  const [call, setCall] = useState<WaiterCall>(IDLE)
  const poller = useRef<number | null>(null)
  const tickTimer = useRef<number | null>(null)

  const stop = useCallback(() => {
    if (poller.current !== null) {
      window.clearInterval(poller.current)
      poller.current = null
    }
    if (tickTimer.current !== null) {
      window.clearInterval(tickTimer.current)
      tickTimer.current = null
    }
  }, [])

  const poll = useCallback((callId: string) => {
    apiClient
      .get<CallGuestView>(EP.CALL_TRACK(callId), { skipAuth: true })
      .then((view) => {
        setCall((prev) => ({
          ...prev,
          phase: phaseFor(view),
          estimateSeconds: view.estimateSeconds,
        }))
        if (view.status === 'done' || view.status === 'cancelled') stop()
      })
      .catch(() => {
        // a transient poll failure keeps the last known phase rather than resetting it
      })
  }, [stop])

  const request = useCallback(
    (reasonId: string | null, note: string) => {
      if (!tableToken) return
      stop()
      const sentAt = new Date()
      setCall({ ...IDLE, phase: 'finding', reasonId, note, sentAt })
      apiClient
        .post<CallGuestView>(EP.GUEST_CALL(tableToken), { reasonId: reasonId ?? undefined, note: note || undefined }, { skipAuth: true })
        .then((view) => {
          setCall((prev) => ({ ...prev, id: view.id, phase: phaseFor(view), estimateSeconds: view.estimateSeconds }))
          poller.current = window.setInterval(() => poll(view.id), POLL_MS)
          tickTimer.current = window.setInterval(() => {
            setCall((prev) => ({ ...prev, elapsedSeconds: prev.elapsedSeconds + 1 }))
          }, 1000)
        })
        .catch(() => {
          // Keep the call form open with a visible error instead of silently reverting to idle —
          // see product-gap.md #12. The guest knows the request didn't go through and can retry.
          setCall({ ...IDLE, error: "Couldn't send your request. Please try again." })
        })
    },
    [tableToken, stop, poll],
  )

  /** "Call again" from the late state: send a fresh request with the same reason/note. */
  const callAgain = useCallback(() => {
    request(call.reasonId, call.note)
  }, [call.reasonId, call.note, request])

  const cancel = useCallback(() => {
    const id = call.id
    stop()
    setCall(IDLE)
    if (id) {
      apiClient.post(EP.CALL_TRACK_CANCEL(id), {}, { skipAuth: true }).catch(() => {
        // best-effort; the guest has already moved on locally
      })
    }
  }, [call.id, stop])

  const reset = useCallback(() => {
    stop()
    setCall(IDLE)
  }, [stop])

  useEffect(() => stop, [stop])

  return { call, request, callAgain, cancel, reset }
}

export function formatClock(totalSeconds: number) {
  const s = Math.max(0, Math.floor(totalSeconds))
  const mm = String(Math.floor(s / 60)).padStart(2, '0')
  const ss = String(s % 60).padStart(2, '0')
  return `${mm}:${ss}`
}

export function formatTimeOfDay(date: Date | null) {
  if (!date) return ''
  return date
    .toLocaleTimeString('en-GB', { hour: 'numeric', minute: '2-digit', hour12: true })
    .toLowerCase()
}

export function formatDuration(totalSeconds: number) {
  const s = Math.round(totalSeconds)
  const m = Math.floor(s / 60)
  const r = s % 60
  return m > 0 ? `${m} min ${r} sec` : `${r} sec`
}
