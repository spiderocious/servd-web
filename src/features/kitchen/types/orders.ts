import type { Money } from '@shared/utils/money'

/** Real order lifecycle (order.types.go): incoming -> preparing (auto, or when the kitchen starts
 * its ticket) -> ready (kitchen ticket goes ready) -> served. voided is terminal from any
 * non-terminal state. */
export type OrderStatus = 'incoming' | 'preparing' | 'ready' | 'served' | 'voided'

export interface OrderLineView {
  id: string
  itemId: string
  itemName: string
  variationLabel: string | null
  sideLabels: string[]
  qty: number
  unitPrice: Money
  lineTotal: Money
  note: string | null
}

/** The full staff-facing order (GET /staff/branches/:id/orders). This is the board's source of
 * truth for status/column — the ticket-level endpoint drops a ticket entirely once it goes ready
 * (see kitchen-orders-board-screen.tsx), so `OrderStatus` is what drives the Kanban column. */
export interface OrderView {
  id: string
  ref: string
  branchId: string
  tableId: string | null
  sessionId: string | null
  status: OrderStatus
  paymentState: 'unpaid' | 'paid'
  paymentMode: string
  subtotal: Money
  discount: Money
  serviceCharge: Money
  taxTotal: Money
  total: Money
  prepTargetMinutes: number
  note: string | null
  lines: OrderLineView[]
  placedAt: string
  startedAt: string | null
  readyAt: string | null
  servedAt: string | null
  voidedAt: string | null
}
