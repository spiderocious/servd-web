import type { Money } from '@shared/utils/money'

/** Real order lifecycle (order.types.go): incoming -> preparing (auto, 30s, or when the kitchen
 * starts its ticket) -> ready (kitchen ticket goes ready) -> served. voided is terminal from any
 * non-terminal state. There is no owner/staff action that sets "ready" directly — it only ever
 * follows from the order's kitchen ticket(s) going ready (see TicketView below). */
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

/** The full staff-facing order (GET /staff/branches/:id/orders, GET /staff/orders/:id). */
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

export interface TicketLineView {
  orderLineId: string
  itemName: string
  variationLabel: string | null
  sideLabels: string[]
  qty: number
  note: string | null
  done: boolean
}

/** The kitchen ticket behind an order (GET /staff/branches/:id/tickets). An order can in principle
 * have more than one ticket (e.g. split by station), but this build treats "the" ticket for an
 * order as the first one returned for it — real multi-ticket orders aren't exercised by any real
 * menu item yet. new -> preparing -> ready is monotone; a ticket cannot move backwards. */
export interface TicketView {
  id: string
  orderId: string
  orderRef: string
  tableId: string | null
  status: 'new' | 'preparing' | 'ready'
  late: boolean
  note: string | null
  lines: TicketLineView[]
  placedAt: string
  targetAt: string
  startedAt: string | null
  readyAt: string | null
}
