import type { Money } from "@shared/utils/money";

/** FLAG-21: period summary — the compare/per-item/per-waiter breakdowns below now exist
 * alongside this; see `SummaryComparison`, `ItemSalesView`, `WaiterCallsBreakdown`. An itemized
 * payments list still doesn't exist as its own endpoint — point that at FLAG-17's
 * `GET /owner/orders` instead (header+total rows, same as the Finance sales archive). */
export interface SummaryView {
  orders: number;
  paidOrders: number;
  voidedOrders: number;
  gross: Money;
  tax: Money;
  serviceCharge: Money;
  discount: Money;
  paidGross: Money;
  from: string;
  to: string;
}

/** One day of the real sales chart — day-level only, never month/item/category. */
export interface SalesPoint {
  day: string;
  orders: number;
  gross: Money;
}

/** One payment method's share of the mix — real and complete; there is no itemized
 * recent-payments list behind this (same FLAG-17 gap). */
export interface PaymentSlice {
  method: string;
  payments: number;
  amount: Money;
  fee: Money;
}

/** Headline totals — see `WaiterCallsBreakdown` for the per-waiter/per-reason split. Individual
 * call records (table, guest note, event timeline) still don't exist as an endpoint. */
export interface WaiterCallsView {
  calls: number;
  completed: number;
  cancelled: number;
  avgResponseSeconds: number;
  withinTwoMin: number;
  withinTwoMinPct: number;
  from: string;
  to: string;
}

/** FLAG-21: one menu item's sales over the window. */
export interface ItemSales {
  itemId: string;
  name: string;
  qty: number;
  orders: number;
  gross: Money;
}

/** FLAG-21: `GET /owner/reports/sales/items?top=N` — best-selling first; `top`/`lowest` are
 * convenience slices for "best/lowest seller" tiles, `null` when the period has no sales. */
export interface ItemSalesView {
  items: ItemSales[];
  top: ItemSales | null;
  lowest: ItemSales | null;
  from: string;
  to: string;
}

/** FLAG-21: one waiter's handled-call stats, from `GET /owner/reports/waiter-calls/breakdown`. */
export interface WaiterCallStat {
  waiterId: string;
  name: string;
  calls: number;
  completed: number;
  avgResponseSeconds: number;
}

/** FLAG-21: one call-reason's volume. `reasonId` is `""` and `label` is "Unspecified" when the
 * guest picked no reason. */
export interface ReasonStat {
  reasonId: string;
  label: string;
  calls: number;
  completed: number;
}

/** FLAG-21: `GET /owner/reports/waiter-calls/breakdown`. */
export interface WaiterCallsBreakdown {
  byWaiter: WaiterCallStat[];
  byReason: ReasonStat[];
  from: string;
  to: string;
}

/** FLAG-21: `GET /owner/reports/summary/compare` — the current window's summary alongside the
 * immediately preceding equal-length window, plus signed % deltas. A delta is `null` when the
 * previous period's base was zero (render "—", not a fabricated percentage). */
export interface SummaryComparison {
  current: SummaryView;
  previous: SummaryView;
  deltas: SummaryDelta;
}

export interface SummaryDelta {
  orders: number | null;
  paidGross: number | null;
  gross: number | null;
}

export type ReportRange = "today" | "7d" | "30d" | "90d" | "mtd";
