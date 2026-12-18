export interface TicketLineView {
  orderLineId: string
  itemName: string
  variationLabel: string | null
  sideLabels: string[]
  qty: number
  note: string | null
  done: boolean
  /** ISO timestamp this line was marked done, or null — drive per-dish elapsed time off this
   * instead of a client clock (GAP 6). */
  doneAt: string | null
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
  /** GAP 7: the station this ticket is routed to, or null if unrouted. */
  stationId: string | null
}
