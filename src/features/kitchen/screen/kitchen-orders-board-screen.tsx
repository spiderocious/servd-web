import { useCallback, useEffect, useState } from 'react'
import { Repeat, Show } from 'meemaw'
import { KitchenShell } from '../layout/kitchen-shell'
import { KitchenTicket, type TicketStatus } from '@ui/components/kitchen-ticket'
import { useAuth } from '@shared/context/auth-context'
import { useToast } from '@shared/context/toast-context'
import { apiClient } from '@shared/services/api-client'
import { EP } from '@shared/constants/endpoints'
import { sseClient } from '@shared/services/sse-client'
import { ApiError } from '@shared/types/api-error'
import { resolveError } from '@shared/api/codes'
import type { OrderView } from '../types/orders'
import type { TicketView } from '../types/tickets'
import type { BusinessView, BranchView } from '@features/owner/types/settings'

const POLL_MS = 10_000

interface StationView {
  id: string
  name: string
}

const COLUMNS: { id: TicketStatus; label: string; dotClass: string }[] = [
  { id: 'new', label: 'New', dotClass: 'bg-[var(--color-brand-primary)]' },
  { id: 'preparing', label: 'Preparing', dotClass: 'bg-[var(--color-warning-solid)]' },
  { id: 'ready', label: 'Ready', dotClass: 'bg-[var(--color-positive-solid)]' },
]

function columnFor(order: OrderView): TicketStatus | null {
  if (order.status === 'incoming') return 'new'
  if (order.status === 'preparing') return 'preparing'
  if (order.status === 'ready') return 'ready'
  return null
}

function minsBetween(a: string, bMs: number) {
  return Math.max(0, Math.floor((bMs - new Date(a).getTime()) / 60_000))
}

function timerLabel(order: OrderView, now: number) {
  if (order.status === 'ready') {
    return `Ready ${minsBetween(order.readyAt ?? order.placedAt, now)}:00`
  }
  const from = order.startedAt ?? order.placedAt
  return `${minsBetween(from, now)}:00`
}

function isLate(order: OrderView, now: number) {
  if (order.status !== 'preparing' || !order.startedAt) return false
  return minsBetween(order.startedAt, now) > order.prepTargetMinutes
}

/** Renders into `KitchenTicket`'s "Table {tableNumber}" header, so this must be just the bare
 * label — never a sentence — and a counter/pickup order (no `tableId`) needs a distinct, honest
 * fallback rather than reading as a missing table. */
function tableHeaderLabel(tableId: string | null, tables: { id: string; label: string }[]) {
  if (!tableId) return 'Counter'
  return tables.find((t) => t.id === tableId)?.label.replace(/^Table\s*/i, '') ?? '—'
}

function doneAgoLabel(doneAt: string | null, now: number): string | null {
  if (!doneAt) return null
  const mins = minsBetween(doneAt, now)
  return mins < 1 ? 'just now' : `${mins}m ago`
}

/**
 * @figma-screen Kitchen · Orders board
 * @figma-node   2107:394
 * @figma-url    https://www.figma.com/design/dsroCp3uKgv0ksHAbiB2en/Servd?node-id=2107-394
 * @figma-mobile 2115:683
 * @figma-verified 2026-12-18
 * @route rendered at /kitchen/display (via KitchenDisplayScreen); not directly routed itself
 * @figma-note Kanban New/Preparing/Ready board with kitchen-ticket cards. 2107:394 is the
 *   desktop/tablet frame (1194x834); 2115:683 the mobile frame. Figma page "Waiter & Kitchen" →
 *   "Kitchen app · All flows" (2256:1942). Kitchen app is still fully on mock (NOTE-25 / blocked on
 *   staff-login GAP) — diverges from any real-data design intent.
 */
export function KitchenOrdersBoardScreen() {
  const { user } = useAuth()
  const { toast } = useToast()
  const branchId = user?.homeBranchId ?? null

  const [now, setNow] = useState(() => Date.now())
  const [orders, setOrders] = useState<OrderView[]>([])
  const [tickets, setTickets] = useState<TicketView[]>([])
  const [tables, setTables] = useState<{ id: string; label: string }[]>([])
  const [stations, setStations] = useState<StationView[]>([])
  const [business, setBusiness] = useState<BusinessView | null>(null)
  const [branch, setBranch] = useState<BranchView | null>(null)
  const [busyId, setBusyId] = useState<string | null>(null)

  const load = useCallback(async () => {
    if (!branchId) return
    try {
      const [o, t] = await Promise.all([
        apiClient.get<OrderView[]>(EP.STAFF_BRANCH_ORDERS(branchId)),
        apiClient.get<TicketView[]>(`${EP.STAFF_BRANCH_TICKETS(branchId)}?status=all`),
      ])
      setOrders(o ?? [])
      setTickets(t ?? [])
    } catch (err) {
      toast(err instanceof ApiError ? resolveError(err).message : 'Could not load orders.', 'error')
    }
  }, [branchId, toast])

  useEffect(() => {
    if (!branchId) return
    apiClient
      .get<{ id: string; label: string }[]>(EP.STAFF_BRANCH_TABLES(branchId))
      .then((rows) => setTables(rows ?? []))
      .catch(() => setTables([]))
  }, [branchId])

  useEffect(() => {
    if (!branchId) return
    apiClient
      .get<StationView[]>(EP.STAFF_BRANCH_STATIONS(branchId))
      .then((rows) => setStations(rows ?? []))
      .catch(() => setStations([]))
  }, [branchId])

  useEffect(() => {
    Promise.all([
      apiClient.get<BusinessView>(EP.OWNER_BUSINESS_PROFILE),
      apiClient.get<BranchView[]>(EP.OWNER_BUSINESS_BRANCHES),
    ])
      .then(([biz, branches]) => {
        setBusiness(biz)
        setBranch(branches.find((b) => b.id === branchId) ?? null)
      })
      .catch(() => {
        // Non-critical — the shell falls back to a blank name rather than blocking the board.
      })
  }, [branchId])

  useEffect(() => {
    load()
    const id = window.setInterval(load, POLL_MS)
    return () => window.clearInterval(id)
  }, [load])

  useEffect(() => {
    let debounce: number | undefined
    const onEvent = () => {
      window.clearTimeout(debounce)
      debounce = window.setTimeout(load, 150)
    }
    const unsubs = [
      sseClient.subscribe('order.order.created', onEvent),
      sseClient.subscribe('order.order.status_changed', onEvent),
      sseClient.subscribe('order.ticket.updated', onEvent),
    ]
    return () => {
      window.clearTimeout(debounce)
      unsubs.forEach((u) => u())
    }
  }, [load])

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 15_000)
    return () => window.clearInterval(id)
  }, [])

  async function run(key: string, action: () => Promise<unknown>, successMsg: string) {
    setBusyId(key)
    try {
      await action()
      toast(successMsg, 'success')
      await load()
    } catch (err) {
      toast(err instanceof ApiError ? resolveError(err).message : 'That action failed.', 'error')
    } finally {
      setBusyId(null)
    }
  }

  function advance(order: OrderView, ticket: TicketView | undefined) {
    if (!ticket) return
    if (order.status === 'incoming') {
      run(order.id, () => apiClient.post(EP.STAFF_TICKET_START(ticket.id), {}), 'Ticket moved to Preparing')
    } else if (order.status === 'preparing') {
      run(order.id, () => apiClient.post(EP.STAFF_TICKET_READY(ticket.id), {}), 'Ticket marked Ready')
    }
  }

  function toggleItem(order: OrderView, ticket: TicketView, lineId: string) {
    run(order.id, () => apiClient.post(EP.STAFF_TICKET_LINE_DONE(ticket.id, lineId), {}), 'Item updated')
  }

  function routeTicket(order: OrderView, ticket: TicketView, stationId: string | null) {
    run(
      `${order.id}-station`,
      () => apiClient.post(EP.STAFF_TICKET_STATION(ticket.id), { stationId }),
      stationId ? 'Ticket routed' : 'Ticket unrouted',
    )
  }

  const readyToday = orders.filter((o) => o.status === 'ready' || o.status === 'served')
  const avgPrepToday = (() => {
    const done = readyToday.filter((o) => o.readyAt && o.startedAt)
    if (done.length === 0) return '—'
    const totalMins = done.reduce((sum, o) => sum + minsBetween(o.startedAt!, new Date(o.readyAt!).getTime()), 0)
    return `${Math.round(totalMins / done.length)}m`
  })()
  const servedToday = orders.filter((o) => o.status === 'served').length
  const rightNowLate = orders.filter((o) => isLate(o, now)).length

  return (
    <KitchenShell
      active="orders"
      restaurantName={business?.name ?? ''}
      branchName={branch?.name ?? ''}
      headerStats={{ avgPrepToday, servedToday, rightNowLate }}
    >
      <div className="flex-1 min-h-0 overflow-y-auto md:overflow-y-hidden">
        <div className="flex flex-col md:flex-row gap-5 md:gap-[14px] md:h-full px-4 md:px-5 py-4">
          <Repeat each={COLUMNS}>
            {(col) => {
              const columnOrders = orders.filter((o) => columnFor(o) === col.id)
              return (
                <div key={col.id} className="flex flex-col gap-3 md:flex-1 md:max-w-[420px] md:h-full md:min-h-0">
                  <div className="flex items-center gap-2 px-0.5 shrink-0">
                    <span className={`w-[10px] h-[10px] rounded-full ${col.dotClass}`} aria-hidden="true" />
                    <span className="text-[16px] leading-5 font-semibold text-[var(--color-text-primary)]">
                      {col.label}
                    </span>
                    <span className="h-[18px] min-w-[24px] px-1.5 flex items-center justify-center rounded-pill bg-[var(--color-page-bg)] text-[12px] leading-4 font-medium text-[var(--color-text-muted)] tabular-nums">
                      {columnOrders.length}
                    </span>
                  </div>

                  <div className="flex flex-col gap-3 md:flex-1 md:min-h-0 md:overflow-y-auto pb-2 pr-0.5">
                    <Show when={columnOrders.length > 0} fallback={
                      <div className="flex items-center justify-center min-h-[80px] rounded-[14px] border border-dashed border-[var(--color-border-subtle)]">
                        <span className="text-[13px] text-[var(--color-text-muted)]">No tickets</span>
                      </div>
                    }>
                      <Repeat each={columnOrders}>
                        {(order) => {
                          const ticket = tickets.find((t) => t.orderId === order.id)
                          const items = ticket
                            ? ticket.lines.map((l) => ({
                                quantity: l.qty,
                                name: l.itemName,
                                note: l.note,
                                done: l.done,
                                doneLabel: doneAgoLabel(l.doneAt, now),
                              }))
                            : order.lines.map((l) => ({ quantity: l.qty, name: l.itemName, note: l.note }))
                          return (
                            <KitchenTicket
                              key={order.id}
                              tableNumber={tableHeaderLabel(order.tableId, tables)}
                              orderId={order.ref}
                              timerLabel={timerLabel(order, now)}
                              late={isLate(order, now)}
                              status={col.id}
                              items={items}
                              onToggleItem={
                                order.status !== 'ready' && ticket
                                  ? (i) => toggleItem(order, ticket, ticket.lines[i]!.orderLineId)
                                  : undefined
                              }
                              onAction={order.status !== 'ready' ? () => advance(order, ticket) : undefined}
                              actionDisabled={busyId === order.id || (order.status !== 'ready' && !ticket)}
                              footerSlot={
                                ticket && stations.length > 0 ? (
                                  <select
                                    value={ticket.stationId ?? ''}
                                    onChange={(e) => routeTicket(order, ticket, e.target.value || null)}
                                    disabled={busyId === `${order.id}-station`}
                                    aria-label="Route to station"
                                    className="h-8 px-2 rounded-[8px] border border-[var(--color-border-subtle)] text-[12px] text-[var(--color-text-primary)] bg-[var(--color-panel-bg)]"
                                  >
                                    <option value="">No station</option>
                                    {stations.map((s) => (
                                      <option key={s.id} value={s.id}>
                                        {s.name}
                                      </option>
                                    ))}
                                  </select>
                                ) : undefined
                              }
                            />
                          )
                        }}
                      </Repeat>
                    </Show>
                  </div>
                </div>
              )
            }}
          </Repeat>
        </div>
      </div>
    </KitchenShell>
  )
}
