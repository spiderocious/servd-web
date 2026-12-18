import type { Money } from '@shared/utils/money'

export interface ReportSummary {
  orders: number
  paidOrders: number
  voidedOrders: number
  gross: Money
  tax: Money
  serviceCharge: Money
  discount: Money
  paidGross: Money
  from: string
  to: string
}

export interface PaymentSlice {
  method: string
  payments: number
  amount: Money
  fee: Money
}

export type OrderStatus = 'incoming' | 'preparing' | 'ready' | 'served' | 'voided'
export type PaymentState = 'unpaid' | 'paid' | 'refunded' | 'partial'

export interface TaxLine {
  name: string
  rate: number
  amountMinor: number
}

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

export interface OrderView {
  id: string
  ref: string
  branchId: string
  tableId: string | null
  sessionId: string | null
  status: OrderStatus
  paymentState: PaymentState
  paymentMode: string
  subtotal: Money
  discount: Money
  serviceCharge: Money
  taxTotal: Money
  total: Money
  taxLines: TaxLine[]
  prepTargetMinutes: number
  note: string | null
  lines: OrderLineView[]
  placedAt: string
  startedAt: string | null
  readyAt: string | null
  servedAt: string | null
  voidedAt: string | null
}

/** FLAG-17: one row of the owner's cross-branch sales archive (`GET /owner/orders`) — header +
 * total only, deliberately thinner than `OrderView`. Drill into a row via `GET /staff/orders/:id`
 * for line detail. */
export interface ArchiveOrderView {
  id: string
  ref: string
  branchId: string
  tableId: string | null
  status: OrderStatus
  paymentState: PaymentState
  total: Money
  placedAt: string
}

export interface ArchiveView {
  orders: ArchiveOrderView[]
  /** Opaque token for the next page's `?cursor=`; empty string means this is the last page. */
  nextCursor: string
}

export type PaymentMethod = 'card' | 'transfer' | 'ussd' | 'cash'
export type PaymentStatus = 'pending' | 'successful' | 'failed' | 'refunded' | 'partial'

export interface PaymentView {
  id: string
  ref: string
  orderId: string | null
  provider: string
  providerRef: string | null
  method: PaymentMethod
  amount: Money
  fee: Money
  status: PaymentStatus
  hostedUrl: string | null
  createdAt: string
  paidAt: string | null
}
