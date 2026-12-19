import { useState } from 'react'
import { Repeat } from 'meemaw'
import { KitchenTicket } from '@ui/components/kitchen-ticket'
import ordersMock from '../mocks/orders.json'

type KitchenStatus = 'new' | 'preparing' | 'ready'

type TabDef = { id: KitchenStatus; label: string }

const TABS: TabDef[] = [
  { id: 'new', label: 'Incoming' },
  { id: 'preparing', label: 'Preparing' },
  { id: 'ready', label: 'Ready' },
]

/**
 * @figma-screen Kitchen · Orders (tabbed ticket list)
 * @figma-node   2115:683
 * @figma-url    https://www.figma.com/design/dsroCp3uKgv0ksHAbiB2en/Servd?node-id=2115-683
 * @figma-mobile 2115:683
 * @figma-verified 2026-12-18
 * @route /kitchen/orders
 * @figma-note Figma's kitchen "Orders" is the Kanban board (2107:394 tablet / 2115:683 mobile). This
 *   code screen is a mobile-style Incoming/Preparing/Ready TABBED ticket list rather than the
 *   side-by-side board — mapped to the mobile orders frame (2115:683) as its nearest design origin.
 *   The tabbed layout is a code variant; no separate tabbed-list Figma frame exists. Kitchen on mock (NOTE-25).
 */
export function KitchenOrdersScreen() {
  const [activeTab, setActiveTab] = useState<KitchenStatus>('new')
  const [orders, setOrders] = useState(ordersMock.orders)

  const filtered = orders.filter((o) => o.status === activeTab)

  const countByStatus = (status: KitchenStatus) =>
    orders.filter((o) => o.status === status).length

  function advanceOrder(id: string) {
    setOrders((prev) =>
      prev.map((o) => {
        if (o.id !== id) return o
        const next: Record<KitchenStatus, KitchenStatus | 'done'> = {
          new: 'preparing',
          preparing: 'ready',
          ready: 'done',
        }
        const nextStatus = next[o.status as KitchenStatus]
        if (nextStatus === 'done') return { ...o, status: 'served' }
        return { ...o, status: nextStatus }
      }),
    )
  }

  return (
    <div className="min-h-screen bg-[var(--color-page-bg)] flex flex-col">
      {/* Top bar */}
      <header className="sticky top-0 z-10 bg-[var(--color-panel-bg)] border-b border-[var(--color-border-subtle)] px-[24px] pt-[16px]">
        <div className="flex items-center justify-between mb-[16px]">
          <div>
            <h1 className="text-[24px] leading-8 font-semibold text-[var(--color-text-primary)] tracking-tight">
              Kitchen
            </h1>
            <p className="text-[13px] leading-[18px] text-[var(--color-text-muted)]">
              {ordersMock.stats.pendingOrders} pending · avg {ordersMock.stats.avgPrepTime}
            </p>
          </div>
          <div className="flex items-center gap-[8px] h-[36px] px-[14px] rounded-pill border border-[var(--color-border-subtle)] bg-[var(--color-panel-bg)]">
            <span className="w-[8px] h-[8px] rounded-full bg-[var(--color-positive-fg)] shrink-0" />
            <span className="text-[13px] leading-[18px] font-medium text-[var(--color-text-primary)]">Live</span>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-0">
          {TABS.map((tab) => {
            const count = countByStatus(tab.id)
            const isActive = activeTab === tab.id
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-[6px] px-[16px] py-[10px] text-[14px] font-medium border-b-2 transition-colors ${
                  isActive
                    ? 'border-[var(--color-brand-primary)] text-[var(--color-brand-primary)]'
                    : 'border-transparent text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)]'
                }`}
              >
                {tab.label}
                {count > 0 && (
                  <span
                    className={`inline-flex items-center justify-center min-w-[20px] h-5 px-1 rounded-pill text-[11px] font-semibold ${
                      isActive
                        ? 'bg-[#dce6fb] text-[var(--color-brand-primary)]'
                        : 'bg-[var(--color-page-bg)] text-[var(--color-text-muted)]'
                    }`}
                  >
                    {count}
                  </span>
                )}
              </button>
            )
          })}
        </div>
      </header>

      {/* Tickets grid */}
      <main className="flex-1 p-[24px]">
        {filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-[300px] text-center">
            <p className="text-[18px] leading-6 font-medium text-[var(--color-text-muted)]">
              No {activeTab === 'new' ? 'incoming' : activeTab} orders
            </p>
            <p className="text-[14px] leading-5 text-[var(--color-text-disabled)] mt-1">
              Orders will appear here when they come in.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-[16px]">
            <Repeat each={filtered}>
              {(order) => (
                <KitchenTicket
                  key={order.id}
                  tableNumber={order.tableNumber}
                  orderId={order.orderId}
                  timerLabel={order.timer}
                  late={order.late}
                  status={order.status as KitchenStatus}
                  items={order.items}
                  allergyNote={order.allergyNote}
                  onAction={() => advanceOrder(order.id)}
                />
              )}
            </Repeat>
          </div>
        )}
      </main>
    </div>
  )
}
