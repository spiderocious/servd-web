import { useCallback, useEffect, useState } from 'react'
import { Repeat, Show } from 'meemaw'
import { StatCard } from '@ui/components/stat-card'
import { KitchenShell } from '../layout/kitchen-shell'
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
  branchId: string
  name: string
  sortOrder: number
}

function minsBetween(a: string, b: string) {
  return Math.max(0, Math.floor((new Date(b).getTime() - new Date(a).getTime()) / 60_000))
}

function isToday(iso: string, now: Date) {
  const d = new Date(iso)
  return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth() && d.getDate() === now.getDate()
}

function isLateNow(order: OrderView, nowMs: number) {
  if (order.status !== 'preparing' || !order.startedAt) return false
  return Math.floor((nowMs - new Date(order.startedAt).getTime()) / 60_000) > order.prepTargetMinutes
}

/** Real hourly bucket of orders placed today, for the hours that have actually happened — no
 * fabricated buckets. See flagged-kitchen.md: this is the one dashboard metric with full real
 * support (every order's `placedAt` is real); "Slowest dishes" and "Stations" are not. */
function ordersByHour(orders: OrderView[], now: Date) {
  const currentHour = now.getHours()
  const todays = orders.filter((o) => isToday(o.placedAt, now))
  const counts = new Array(currentHour + 1).fill(0)
  for (const o of todays) {
    const h = new Date(o.placedAt).getHours()
    if (h <= currentHour) counts[h]++
  }
  const data = counts.map((value, h) => ({
    hour: h === currentHour ? 'Now' : formatHour(h),
    value,
    now: h === currentHour,
  }))
  const max = Math.max(1, ...counts)
  const peak = data.reduce((best, b) => (b.value > best.value ? b : best), data[0]!)
  return { data, max, peakLabel: `Peak: ${peak.hour} · ${peak.value} orders`, nowLabel: `Now · ${counts[currentHour]} so far` }
}

function formatHour(h: number) {
  const period = h >= 12 ? 'pm' : 'am'
  const hour12 = h % 12 === 0 ? 12 : h % 12
  return `${hour12}${period}`
}

/** Per-dish order count today, real (from `OrderLineView.itemName`). Average prep time per dish is
 * NOT included — `OrderLineView` itself carries no timing field (ticket-level lines do, via
 * `TicketLineView.doneAt`, but that's a different view this screen doesn't fetch). Shown as
 * count-only rather than inventing a time. */
function dishCountsToday(orders: OrderView[], now: Date) {
  const counts = new Map<string, number>()
  for (const o of orders) {
    if (!isToday(o.placedAt, now)) continue
    for (const l of o.lines) counts.set(l.itemName, (counts.get(l.itemName) ?? 0) + l.qty)
  }
  return [...counts.entries()]
    .map(([name, orderCount]) => ({ name, orderCount }))
    .sort((a, b) => b.orderCount - a.orderCount)
    .slice(0, 4)
}

function OrdersByHourChart({ chart }: { chart: ReturnType<typeof ordersByHour> }) {
  const { data, max, nowLabel } = chart
  return (
    <div className="flex flex-col gap-2 pt-7">
      <div className="flex gap-3 h-[220px] items-start">
        <div className="w-10 shrink-0 h-full flex flex-col items-end justify-between text-[12px] leading-4 text-[var(--color-text-muted)]">
          <span>{max}</span>
          <span>{Math.round(max * 0.75)}</span>
          <span>{Math.round(max * 0.5)}</span>
          <span>{Math.round(max * 0.25)}</span>
          <span>0</span>
        </div>
        <div className="flex-1 relative h-full flex gap-2 items-end">
          {[0, 0.25, 0.5, 0.75, 1].map((frac) => (
            <div
              key={frac}
              className="absolute left-0 right-0 h-px bg-[var(--color-border-subtle)]"
              style={{ bottom: `${frac * 100}%` }}
            />
          ))}
          <Repeat each={data}>
            {(bucket) => {
              const heightPct = (bucket.value / max) * 100
              return (
                <div key={bucket.hour} className="flex-1 flex flex-col items-center justify-end h-full relative group">
                  <div
                    className="w-full rounded-tl-[6px] rounded-tr-[6px] transition-opacity hover:opacity-80"
                    style={{
                      height: `${heightPct}%`,
                      backgroundColor: bucket.now ? 'var(--color-brand-primary)' : 'var(--color-brand-primary-muted)',
                    }}
                  />
                  <Show when={!!bucket.now}>
                    <div className="absolute bottom-[calc(100%+6px)] right-0 bg-[#1f1d1a] px-[10px] py-[6px] rounded-[8px] whitespace-nowrap pointer-events-none">
                      <span className="text-[12px] font-medium text-white leading-4">{nowLabel}</span>
                    </div>
                  </Show>
                </div>
              )
            }}
          </Repeat>
        </div>
      </div>
      <div className="flex gap-2 pl-[52px]">
        <Repeat each={data}>
          {(bucket) => (
            <span
              key={bucket.hour}
              className={`flex-1 text-center text-[12px] leading-4 ${
                bucket.now ? 'font-semibold text-[var(--color-text-primary)]' : 'text-[var(--color-text-muted)]'
              }`}
            >
              {bucket.hour}
            </span>
          )}
        </Repeat>
      </div>
    </div>
  )
}

/**
 * @figma-screen Kitchen · Dashboard
 * @figma-node   2108:428
 * @figma-url    https://www.figma.com/design/dsroCp3uKgv0ksHAbiB2en/Servd?node-id=2108-428
 * @figma-mobile 2115:911
 * @figma-verified 2026-12-18
 * @route /kitchen/dashboard
 * @figma-note "Today in the kitchen" — prep/served/queue/on-time tiles, orders-by-hour chart,
 *   slowest dishes, stations. Figma page "Waiter & Kitchen" → "Kitchen app · All flows" (2256:1942).
 *   Kitchen app still on mock (NOTE-25).
 */
export function KitchenDashboardScreen() {
  const { user } = useAuth()
  const { toast } = useToast()
  const branchId = user?.homeBranchId ?? null

  const [now, setNow] = useState(() => new Date())
  const [orders, setOrders] = useState<OrderView[]>([])
  const [tickets, setTickets] = useState<TicketView[]>([])
  const [stations, setStations] = useState<StationView[]>([])
  const [business, setBusiness] = useState<BusinessView | null>(null)
  const [branch, setBranch] = useState<BranchView | null>(null)
  const [newStationName, setNewStationName] = useState('')
  const [stationBusy, setStationBusy] = useState(false)

  const load = useCallback(async () => {
    if (!branchId) return
    try {
      const [o, t, s] = await Promise.all([
        apiClient.get<OrderView[]>(EP.STAFF_BRANCH_ORDERS(branchId)),
        apiClient.get<TicketView[]>(`${EP.STAFF_BRANCH_TICKETS(branchId)}?status=all`),
        apiClient.get<StationView[]>(EP.STAFF_BRANCH_STATIONS(branchId)),
      ])
      setOrders(o ?? [])
      setTickets(t ?? [])
      setStations((s ?? []).slice().sort((a, b) => a.sortOrder - b.sortOrder))
    } catch (err) {
      toast(err instanceof ApiError ? resolveError(err).message : 'Could not load dashboard data.', 'error')
    }
  }, [branchId, toast])

  async function createStation() {
    if (!branchId || !newStationName.trim()) return
    setStationBusy(true)
    try {
      await apiClient.post(EP.STAFF_BRANCH_STATIONS(branchId), {
        name: newStationName.trim(),
        sortOrder: stations.length,
      })
      setNewStationName('')
      await load()
    } catch (err) {
      toast(err instanceof ApiError ? resolveError(err).message : 'Could not add the station.', 'error')
    } finally {
      setStationBusy(false)
    }
  }

  async function renameStation(station: StationView, name: string) {
    if (!name.trim() || name.trim() === station.name) return
    try {
      await apiClient.patch(EP.STAFF_STATION(station.id), { name: name.trim(), sortOrder: station.sortOrder })
      await load()
    } catch (err) {
      toast(err instanceof ApiError ? resolveError(err).message : 'Could not rename the station.', 'error')
    }
  }

  async function deleteStation(station: StationView) {
    try {
      await apiClient.delete(EP.STAFF_STATION(station.id))
      await load()
    } catch (err) {
      toast(err instanceof ApiError ? resolveError(err).message : 'Could not remove the station.', 'error')
    }
  }

  useEffect(() => {
    Promise.all([
      apiClient.get<BusinessView>(EP.OWNER_BUSINESS_PROFILE),
      apiClient.get<BranchView[]>(EP.OWNER_BUSINESS_BRANCHES),
    ])
      .then(([biz, branches]) => {
        setBusiness(biz)
        setBranch(branches.find((b) => b.id === branchId) ?? null)
      })
      .catch(() => {})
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
    const id = window.setInterval(() => setNow(new Date()), 15_000)
    return () => window.clearInterval(id)
  }, [])

  const nowMs = now.getTime()
  const ordersToday = orders.filter((o) => isToday(o.placedAt, now))
  const readyOrServedToday = ordersToday.filter((o) => (o.status === 'ready' || o.status === 'served') && o.readyAt && o.startedAt)
  const avgPrepTime =
    readyOrServedToday.length === 0
      ? '—'
      : `${Math.round(
          readyOrServedToday.reduce((sum, o) => sum + minsBetween(o.startedAt!, o.readyAt!), 0) / readyOrServedToday.length,
        )} min`
  const lateRightNow = orders.filter((o) => isLateNow(o, nowMs)).length
  const cancelledToday = ordersToday.filter((o) => o.status === 'voided').length

  const kpis = [
    { label: 'Orders today', value: String(ordersToday.length) },
    { label: 'Avg prep time', value: avgPrepTime },
    { label: 'Late right now', value: String(lateRightNow) },
    { label: 'Cancelled today', value: String(cancelledToday) },
  ]

  const chart = ordersByHour(orders, now)
  const dishes = dishCountsToday(orders, now)

  return (
    <KitchenShell active="dashboard" restaurantName={business?.name ?? ''} branchName={branch?.name ?? ''}>
      <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-5 flex flex-col gap-6">
        <div>
          <h1 className="text-[22px] leading-[30px] font-semibold text-[var(--color-text-primary)]">Today in the kitchen</h1>
          <p className="text-[13px] leading-[18px] text-[var(--color-text-muted)] mt-1">Updates live</p>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <Repeat each={kpis}>{(kpi) => <StatCard key={kpi.label} label={kpi.label} value={kpi.value} />}</Repeat>
        </div>

        <div className="flex flex-col lg:flex-row gap-5 items-start">
          {/* Orders by hour — real data */}
          <div className="w-full lg:flex-1 rounded-[14px] border border-[var(--color-border-subtle)] bg-[var(--color-panel-bg)] p-5">
            <div className="flex items-center justify-between mb-4 flex-wrap gap-2">
              <h2 className="text-[16px] leading-[22px] font-semibold text-[var(--color-text-primary)]">Orders by hour</h2>
              <span className="text-[13px] leading-[18px] text-[var(--color-text-muted)]">{chart.peakLabel}</span>
            </div>
            <OrdersByHourChart chart={chart} />
          </div>

          {/* Side column */}
          <div className="w-full lg:w-[360px] shrink-0 flex flex-col gap-5">
            <div className="rounded-[14px] border border-[var(--color-border-subtle)] bg-[var(--color-panel-bg)] p-5">
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-[16px] leading-[22px] font-semibold text-[var(--color-text-primary)]">Slowest dishes</h2>
                <span className="text-[12px] leading-4 text-[var(--color-text-muted)]">by order count (avg prep time not tracked)</span>
              </div>
              <div className="flex flex-col gap-4">
                <Show
                  when={dishes.length > 0}
                  fallback={<p className="text-[13px] text-[var(--color-text-muted)]">No orders yet today.</p>}
                >
                  <Repeat each={dishes}>
                    {(dish) => (
                      <div key={dish.name} className="flex items-center justify-between gap-3">
                        <p className="text-[14px] leading-5 text-[var(--color-text-primary)]">{dish.name}</p>
                        <span className="text-[13px] leading-[18px] text-[var(--color-text-muted)] shrink-0">
                          {dish.orderCount}×
                        </span>
                      </div>
                    )}
                  </Repeat>
                </Show>
                <p className="text-[12px] leading-4 text-[var(--color-text-muted)]">
                  Average prep time per dish isn't tracked by the backend yet — flagged in
                  flagged-kitchen.md.
                </p>
              </div>
            </div>

            <div className="rounded-[14px] border border-[var(--color-border-subtle)] bg-[var(--color-panel-bg)] p-5">
              <h2 className="text-[16px] leading-[22px] font-semibold text-[var(--color-text-primary)] mb-3">Stations right now</h2>
              <Show
                when={stations.length > 0}
                fallback={
                  <p className="text-[13px] leading-[18px] text-[var(--color-text-muted)] mb-3">
                    No stations yet. Add one below — tickets can then be routed to it from the Orders board.
                  </p>
                }
              >
                <div className="flex flex-col gap-2 mb-3">
                  <Repeat each={stations}>
                    {(station) => {
                      const activeCount = tickets.filter(
                        (t) => t.stationId === station.id && t.status !== 'ready',
                      ).length
                      return (
                        <div
                          key={station.id}
                          className="flex items-center gap-3 px-3 py-2 rounded-[10px] bg-[var(--color-page-bg)]"
                        >
                          <input
                            defaultValue={station.name}
                            onBlur={(e) => renameStation(station, e.target.value)}
                            className="flex-1 min-w-0 bg-transparent text-[14px] leading-5 font-medium text-[var(--color-text-primary)] focus:outline-none"
                            aria-label={`Rename ${station.name}`}
                          />
                          <span className="text-[12px] leading-4 tabular-nums text-[var(--color-text-muted)] shrink-0">
                            {activeCount} active
                          </span>
                          <button
                            type="button"
                            onClick={() => deleteStation(station)}
                            className="text-[12px] leading-4 font-medium text-[var(--color-negative-fg)] hover:underline shrink-0"
                          >
                            Remove
                          </button>
                        </div>
                      )
                    }}
                  </Repeat>
                </div>
              </Show>
              <div className="flex items-center gap-2">
                <input
                  value={newStationName}
                  onChange={(e) => setNewStationName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') createStation()
                  }}
                  placeholder="New station name"
                  className="flex-1 min-w-0 h-9 px-3 rounded-[8px] border border-[var(--color-border-subtle)] text-[13px] text-[var(--color-text-primary)] bg-[var(--color-panel-bg)]"
                />
                <button
                  type="button"
                  onClick={createStation}
                  disabled={stationBusy || !newStationName.trim()}
                  className="h-9 px-3 rounded-[8px] text-[13px] font-medium text-white bg-[var(--color-brand-primary)] hover:bg-[var(--color-brand-primary-hover)] disabled:opacity-50"
                >
                  Add
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </KitchenShell>
  )
}
