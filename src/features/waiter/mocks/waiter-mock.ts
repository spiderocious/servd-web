/* Mock data for the waiter screens (Figma 6006 waiter frames). */

export type CallState = "mine" | "waiting" | "done";

export interface WaiterCall {
  id: string;
  tileLabel: string;
  tileNumber: string;
  title: string;
  where: string;
  area: string;
  spot: string;
  note?: string;
  state: CallState;
  /** Seconds elapsed when the screen loads (waiting time, or time since accepted). */
  elapsed: number;
  order?: { code: string; meta: string };
  floor?: string[];
  table?: string;
}

export const CALLS: WaiterCall[] = [
  {
    id: "c-9",
    tileLabel: "Table",
    tileNumber: "9",
    title: "Order more",
    where: "Terrace · corner by the fan · 2 guests",
    area: "Terrace",
    spot: "Corner by the fan",
    note: "“Two more Star Radler, and is the catfish still available?”",
    state: "mine",
    elapsed: 72,
    order: { code: "ORD-2047", meta: "3 items · ₦14,000 · Paid in app" },
    floor: ["T4", "T5", "T6", "T7", "T8", "T9", "T10", "T11"],
    table: "T9",
  },
  {
    id: "c-2",
    tileLabel: "Table",
    tileNumber: "2",
    title: "Ask a question",
    where: "Main hall · by the window · 4 guests",
    area: "Main hall",
    spot: "By the window",
    note: "“Is the catfish peppersoup very spicy? We have a kid with us.”",
    state: "waiting",
    elapsed: 125,
    order: { code: "ORD-2041", meta: "4 items · ₦21,500 · Pay at table" },
    floor: ["T1", "T2", "T3", "T12"],
    table: "T2",
  },
  {
    id: "c-vip1",
    tileLabel: "VIP",
    tileNumber: "1",
    title: "Something else",
    where: "VIP lounge · private room · 8 guests",
    area: "VIP lounge",
    spot: "Private room",
    state: "waiting",
    elapsed: 42,
    floor: ["VIP 1", "VIP 2"],
    table: "VIP 1",
  },
  {
    id: "c-bar1",
    tileLabel: "Bar",
    tileNumber: "1",
    title: "Extra plates or cutlery",
    where: "Bar · stool 3 · 2 guests",
    area: "Bar",
    spot: "Stool 3",
    state: "waiting",
    elapsed: 18,
    floor: ["BAR 1", "BAR 2", "BAR 3"],
    table: "BAR 1",
  },
  {
    id: "c-5",
    tileLabel: "Table",
    tileNumber: "5",
    title: "Bring the bill",
    where: "Terrace · 3 guests",
    area: "Terrace",
    spot: "Middle row",
    state: "done",
    elapsed: 48,
  },
  {
    id: "c-12",
    tileLabel: "Table",
    tileNumber: "12",
    title: "Extra plates or cutlery",
    where: "Main hall · 2 guests",
    area: "Main hall",
    spot: "Back wall",
    state: "done",
    elapsed: 61,
  },
];

export const DONE_TODAY = 14;

/* ── Orders ── */

export interface OrderLine {
  qty: number;
  dish: string;
  mod: string;
}

export interface ReadyOrder {
  id: string;
  tile: string;
  title: string;
  status: string;
  waiting: boolean;
  lines: OrderLine[];
}

export const READY_ORDERS: ReadyOrder[] = [
  {
    id: "o-4",
    tile: "4",
    title: "Table 4 · Terrace",
    status: "Ready at the pass · waiting 3 mins",
    waiting: true,
    lines: [
      { qty: 2, dish: "Catfish peppersoup", mod: "Large · extra yaji" },
      { qty: 1, dish: "Fried rice", mod: "With chicken" },
    ],
  },
  {
    id: "o-12",
    tile: "12",
    title: "Table 12 · Main hall",
    status: "Ready at the pass · just now",
    waiting: false,
    lines: [
      { qty: 1, dish: "Jollof rice", mod: "With turkey" },
      { qty: 2, dish: "Zobo", mod: "Chilled" },
    ],
  },
];

export interface KitchenOrder {
  id: string;
  title: string;
  meta: string;
  eta: string;
  late?: boolean;
}

export const KITCHEN_ORDERS: KitchenOrder[] = [
  { id: "k-9", title: "Table 9 · Terrace", meta: "Goat meat peppersoup + fried plantain", eta: "~6 min" },
  { id: "k-3", title: "Table 3 · Main hall", meta: "Small chops · sent 4 min ago", eta: "~8 min" },
  { id: "k-2", title: "Table 2 · Main hall", meta: "Pounded yam & egusi", eta: "Late · 21 min", late: true },
];

export const SERVED_ORDERS: KitchenOrder[] = [
  { id: "s-5", title: "Table 5 · Terrace", meta: "Chapman ×3 · Asun", eta: "38 min ago" },
  { id: "s-6", title: "Table 6 · Terrace", meta: "Ofada rice & ayamase", eta: "52 min ago" },
  { id: "s-1", title: "Table 1 · Main hall", meta: "Peppered snail · Palm wine", eta: "1 hr ago" },
];

/* ── Tables ── */

export type TableTone = "neutral" | "negative" | "warning" | "positive" | "info";

export interface FloorTable {
  id: string;
  label: string;
  area: "main" | "terrace";
  status: string;
  tone: TableTone;
  meta: string;
  free?: boolean;
  calling?: boolean;
  onIt?: boolean;
  owner?: string;
  seats: number;
  guests?: number;
}

export const TABLES: FloorTable[] = [
  { id: "1", label: "T1", area: "main", status: "Free", tone: "neutral", meta: "4 seats", free: true, seats: 4 },
  { id: "2", label: "T2", area: "main", status: "Calling you", tone: "negative", meta: "4 guests · Ask a question", calling: true, seats: 4, guests: 4 },
  { id: "3", label: "T3", area: "main", status: "Food cooking", tone: "warning", meta: "2 guests · small chops ~8 min", seats: 2, guests: 2 },
  { id: "12", label: "T12", area: "main", status: "Food ready", tone: "positive", meta: "2 guests · ready just now", seats: 2, guests: 2 },
  { id: "4", label: "T4", area: "terrace", status: "Food ready", tone: "positive", meta: "3 guests · waiting 3 min", seats: 4, guests: 3 },
  { id: "5", label: "T5", area: "terrace", status: "Served", tone: "info", meta: "3 guests · 38m", seats: 4, guests: 3 },
  { id: "6", label: "T6", area: "terrace", status: "Paid in app", tone: "positive", meta: "2 guests · finishing up", seats: 2, guests: 2 },
  { id: "7", label: "T7", area: "terrace", status: "Free", tone: "neutral", meta: "4 seats", free: true, seats: 4 },
  { id: "9", label: "T9", area: "terrace", status: "You’re on it", tone: "info", meta: "2 guests · Order more · 1:12", onIt: true, seats: 2, guests: 2 },
  { id: "10", label: "T10", area: "terrace", status: "Served", tone: "info", meta: "4 guests · 25m", owner: "Blessing", seats: 4, guests: 4 },
];

export interface TableDetail {
  title: string;
  sub: string;
  banner?: { title: string; quote: string };
  order?: {
    head: string;
    total: string;
    lines: { qty: number; name: string; status: string; tone: "cooking" | "served" | "ready" }[];
  };
}

const DEFAULT_ORDER = (code: string, total: string): TableDetail["order"] => ({
  head: `${code} · Paid in app`,
  total,
  lines: [
    { qty: 1, name: "Jollof rice", status: "Served", tone: "served" },
    { qty: 2, name: "Chapman", status: "Served", tone: "served" },
  ],
});

export const TABLE_DETAILS: Record<string, TableDetail> = {
  "9": {
    title: "Table 9",
    sub: "Terrace · corner by the fan · 2 guests · seated 42 min",
    banner: {
      title: "You’re on it · Order more · 1:12",
      quote: "“Two more Star Radler, and is the catfish still available?”",
    },
    order: {
      head: "ORD-2047 · Paid in app",
      total: "₦14,000",
      lines: [
        { qty: 1, name: "Goat meat peppersoup", status: "Cooking · ~6 min", tone: "cooking" },
        { qty: 1, name: "Fried plantain", status: "Cooking · ~6 min", tone: "cooking" },
        { qty: 1, name: "Chapman", status: "Served", tone: "served" },
      ],
    },
  },
  "2": {
    title: "Table 2",
    sub: "Main hall · by the window · 4 guests · seated 31 min",
    banner: { title: "Calling you · Ask a question · 2:05", quote: "“Is the catfish peppersoup very spicy? We have a kid with us.”" },
    order: {
      head: "ORD-2041 · Pay at table",
      total: "₦21,500",
      lines: [{ qty: 1, name: "Pounded yam & egusi", status: "Late · 21 min", tone: "cooking" }],
    },
  },
  "3": {
    title: "Table 3",
    sub: "Main hall · 2 guests · seated 18 min",
    order: {
      head: "ORD-2044 · Pay at table",
      total: "₦8,200",
      lines: [{ qty: 1, name: "Small chops", status: "Cooking · ~8 min", tone: "cooking" }],
    },
  },
  "12": {
    title: "Table 12",
    sub: "Main hall · back wall · 2 guests · seated 24 min",
    order: {
      head: "ORD-2045 · Paid in app",
      total: "₦11,600",
      lines: [
        { qty: 1, name: "Jollof rice", status: "Ready at the pass", tone: "ready" },
        { qty: 2, name: "Zobo", status: "Ready at the pass", tone: "ready" },
      ],
    },
  },
  "4": {
    title: "Table 4",
    sub: "Terrace · 3 guests · seated 35 min",
    order: {
      head: "ORD-2043 · Paid in app",
      total: "₦19,800",
      lines: [
        { qty: 2, name: "Catfish peppersoup", status: "Ready at the pass", tone: "ready" },
        { qty: 1, name: "Fried rice", status: "Ready at the pass", tone: "ready" },
      ],
    },
  },
  "5": { title: "Table 5", sub: "Terrace · 3 guests · seated 38 min", order: DEFAULT_ORDER("ORD-2039", "₦16,400") },
  "6": { title: "Table 6", sub: "Terrace · 2 guests · finishing up", order: DEFAULT_ORDER("ORD-2036", "₦9,900") },
  "10": { title: "Table 10", sub: "Terrace · 4 guests · Blessing’s table", order: DEFAULT_ORDER("ORD-2040", "₦27,300") },
};

export const SHIFT_STATS = [
  { value: "14", label: "Calls answered" },
  { value: "1m 08s", label: "Avg response" },
  { value: "11", label: "Orders served" },
  { value: "9", label: "Your tables" },
];
