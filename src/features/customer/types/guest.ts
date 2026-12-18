import type { Money } from "@shared/utils/money";

/* ── GET /menu/:tableToken ── */

export interface GuestBusiness {
  id: string;
  name: string;
}

export interface GuestGroup {
  id: string;
  name: string;
  color: string | null;
}

export interface GuestVariation {
  id: string;
  label: string;
  price: Money | null; // null = not offered in this variation
  soldOut: boolean;
}

export interface GuestSide {
  id: string;
  label: string;
  price: Money;
  soldOut: boolean;
}

export interface GuestItem {
  id: string;
  name: string;
  tag: string | null;
  description: string | null;
  photoUrl: string | null;
  prepMinutes: number | null;
  popular: boolean;
  soldOut: boolean;
  basePrice: Money | null; // null when the item uses variations
  fromPrice: Money | null; // "from {min}" when variations exist
  // The backend's Go []T marshals null (not []) when an item has none — see flagged.md. Never
  // index these directly; always go through variationsFor()/sidesFor() in use-cart.ts.
  variations: GuestVariation[] | null;
  sides: GuestSide[] | null;
}

export interface GuestCategory {
  id: string;
  name: string;
  items: GuestItem[];
}

export interface GuestMenuView {
  business: GuestBusiness;
  menuGroup: GuestGroup;
  categories: GuestCategory[];
  currency: string;
}

/* ── POST /orders/:tableToken, GET /orders/ref/:ref/track ── */

export interface PlaceLineReq {
  itemId: string;
  variationId?: string;
  sideIds: string[];
  qty: number;
  note?: string;
}

export interface PlaceOrderReq {
  lines: PlaceLineReq[];
  note?: string;
}

export interface OrderLineView {
  id: string;
  itemId: string;
  itemName: string;
  variationLabel: string | null;
  sideLabels: string[];
  qty: number;
  unitPrice: Money;
  lineTotal: Money;
  note: string | null;
}

export interface TaxLine {
  ruleId: string;
  name: string;
  type: "on_top" | "included";
  amount: Money;
  showOnReceipt: boolean;
}

/** The full order view POST /orders/:tableToken returns right after placing — has the order id
 * needed to launch payment. The guest tracker (GET /orders/ref/:ref/track) returns the thinner
 * OrderTrackView below instead, which has no id, only a ref. */
export interface OrderView {
  id: string;
  ref: string;
  branchId: string;
  tableId: string | null;
  sessionId: string | null;
  status: string; // incoming | preparing | ready | served | voided (confirmed against order.types.go — auto-advances incoming -> preparing 30s after placedAt)
  paymentState: string; // unpaid | paid
  paymentMode: string;
  subtotal: Money;
  discount: Money;
  serviceCharge: Money;
  taxTotal: Money;
  total: Money;
  taxLines: TaxLine[];
  prepTargetMinutes: number;
  note: string | null;
  lines: OrderLineView[];
  placedAt: string;
  startedAt: string | null;
  readyAt: string | null;
  servedAt: string | null;
  voidedAt: string | null;
}

export interface OrderTrackView {
  ref: string;
  status: string;
  subtotal: Money;
  taxTotal: Money;
  total: Money;
  prepTargetMinutes: number;
  lines: OrderLineView[];
  placedAt: string;
  readyAt: string | null;
}

/* ── POST /calls/:tableToken, GET /calls/track/:id ── */

export interface CreateCallReq {
  reasonId?: string;
  note?: string;
}

export interface CallGuestView {
  id: string;
  status: string; // open | accepted | done | cancelled
  estimateSeconds: number;
  takingLonger: boolean;
  createdAt: string;
}

/* ── GET /ref/call-reasons ── */

export interface CallReasonView {
  id: string;
  label: string;
  sortOrder: number;
  isSystem: boolean;
}

/* ── POST /orders/:tableToken/pay (FLAG-23: real guest-initiated charge) ── */

export interface PaymentView {
  id: string;
  ref: string;
  orderId: string;
  provider: string;
  method: "card" | "transfer";
  status: "pending" | "successful" | "failed";
  amount: Money;
  fee: Money;
  hostedUrl: string | null;
  createdAt: string;
  paidAt: string | null;
}
