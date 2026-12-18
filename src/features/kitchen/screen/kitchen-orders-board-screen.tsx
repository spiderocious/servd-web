import { useState } from 'react'
import { Repeat, Show } from 'meemaw'
import { KitchenShell } from '../layout/kitchen-shell'
import { KitchenTicket, type TicketStatus } from '@ui/components/kitchen-ticket'
import boardMock from '../mocks/kitchen-orders-board.json'

interface BoardTicket {
  id: string
  tableNumber: number
  orderId: string
  location: string
  serverName: string
  status: TicketStatus
  timerLabel: string
  items: { quantity: number; name: string; note?: string | null; done?: boolean }[]
}

const COLUMNS: { id: TicketStatus; label: string; dotClass: string }[] = [
  { id: 'new', label: 'New', dotClass: 'bg-[var(--color-brand-primary)]' },
  { id: 'preparing', label: 'Preparing', dotClass: 'bg-[var(--color-warning-solid)]' },
  { id: 'ready', label: 'Ready', dotClass: 'bg-[var(--color-positive-solid)]' },
]

const NEXT_STATUS: Record<TicketStatus, TicketStatus | null> = {
  new: 'preparing',
  preparing: 'ready',
  ready: null,
}

function isLate(ticket: BoardTicket) {
  if (ticket.status !== 'preparing') return false
  const [min] = ticket.timerLabel.split(':').map(Number)
  return min >= 15
}

export function KitchenOrdersBoardScreen() {
  const [tickets, setTickets] = useState<BoardTicket[]>(boardMock.tickets as BoardTicket[])

  function advance(id: string) {
    setTickets((prev) =>
      prev.map((t) => {
        if (t.id !== id) return t
        const next = NEXT_STATUS[t.status]
        if (!next) return t
        return {
          ...t,
          status: next,
          timerLabel: next === 'ready' ? 'Ready 0:00' : t.timerLabel,
        }
      }),
    )
  }

  function toggleItem(id: string, index: number) {
    setTickets((prev) =>
      prev.map((t) => {
        if (t.id !== id) return t
        const items = t.items.map((it, i) => (i === index ? { ...it, done: !it.done } : it))
        return { ...t, items }
      }),
    )
  }

  return (
    <KitchenShell
      active="orders"
      restaurantName={boardMock.restaurant.name}
      branchName={boardMock.restaurant.branch}
      headerStats={boardMock.headerStats}
    >
      <div className="flex-1 min-h-0 overflow-y-auto md:overflow-y-hidden">
        <div className="flex flex-col md:flex-row gap-5 md:gap-[14px] md:h-full px-4 md:px-5 py-4">
          <Repeat each={COLUMNS}>
            {(col) => {
              const columnTickets = tickets.filter((t) => t.status === col.id)
              return (
                <div key={col.id} className="flex flex-col gap-3 md:flex-1 md:max-w-[420px] md:h-full md:min-h-0">
                  <div className="flex items-center gap-2 px-0.5 shrink-0">
                    <span className={`w-[10px] h-[10px] rounded-full ${col.dotClass}`} aria-hidden="true" />
                    <span className="text-[16px] leading-5 font-semibold text-[var(--color-text-primary)]">
                      {col.label}
                    </span>
                    <span className="h-[18px] min-w-[24px] px-1.5 flex items-center justify-center rounded-pill bg-[var(--color-page-bg)] text-[12px] leading-4 font-medium text-[var(--color-text-muted)] tabular-nums">
                      {columnTickets.length}
                    </span>
                  </div>

                  <div className="flex flex-col gap-3 md:flex-1 md:min-h-0 md:overflow-y-auto pb-2 pr-0.5">
                    <Show when={columnTickets.length > 0} fallback={
                      <div className="flex items-center justify-center min-h-[80px] rounded-[14px] border border-dashed border-[var(--color-border-subtle)]">
                        <span className="text-[13px] text-[var(--color-text-muted)]">No tickets</span>
                      </div>
                    }>
                      <Repeat each={columnTickets}>
                        {(ticket) => (
                          <KitchenTicket
                            key={ticket.id}
                            tableNumber={ticket.tableNumber}
                            orderId={ticket.orderId}
                            location={ticket.location}
                            serverName={ticket.serverName}
                            timerLabel={ticket.timerLabel}
                            late={isLate(ticket)}
                            status={ticket.status}
                            items={ticket.items}
                            onToggleItem={ticket.status !== 'ready' ? (i) => toggleItem(ticket.id, i) : undefined}
                            onAction={ticket.status !== 'ready' ? () => advance(ticket.id) : undefined}
                          />
                        )}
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
