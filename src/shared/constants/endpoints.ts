/**
 * Every backend route the frontend calls, keyed by domain, matching
 * ai-engineering/sprints/003-16-12-2026-backend-core/backend/API.md exactly.
 *
 * Paths are relative to `/api/v1` (the api-client composes the base URL + this prefix) except
 * `/healthz`/`/metrics`, which are served at the root and not used here. A path with a param is a
 * function; a static path is a plain string. Never write a path inline anywhere else — always
 * reference `EP.*`.
 *
 * Admin routes (`/admin/*`) are intentionally NOT included — they belong to the separate admin
 * console app's own endpoints file (see ai-engineering/sprints/004-17-12-2026-frontend-integration/admin/).
 */
export const EP = {
  /* Platform */
  STREAM: '/stream',

  /* Identity — auth, users, roles */
  AUTH_OTP: '/auth/otp',
  AUTH_SIGNUP: '/auth/signup',
  AUTH_LOGIN: '/auth/login',
  AUTH_REFRESH: '/auth/refresh',
  AUTH_LOGOUT: '/auth/logout',
  AUTH_ME: '/auth/me',
  AUTH_PIN: '/auth/pin',
  AUTH_PIN_VERIFY: '/auth/pin/verify',
  OWNER_PERMISSIONS: '/owner/permissions',
  OWNER_ROLES: '/owner/roles',
  OWNER_ROLE: (roleId: string) => `/owner/roles/${roleId}`,
  OWNER_STAFF: '/owner/staff',
  // GAP 12: edit a teammate's name/phone/role/branch after invite.
  OWNER_STAFF_MEMBER: (staffId: string) => `/owner/staff/${staffId}`,

  /* Business — profile, branches, areas, devices, settings */
  OWNER_BUSINESS_PROFILE: '/owner/business/profile',
  OWNER_BUSINESS_BRANCHES: '/owner/business/branches',
  OWNER_BUSINESS_BRANCH: (branchId: string) => `/owner/business/branches/${branchId}`,
  OWNER_BUSINESS_BRANCH_AREAS: (branchId: string) => `/owner/business/branches/${branchId}/areas`,
  OWNER_BUSINESS_AREAS: '/owner/business/areas',
  OWNER_BUSINESS_BRANCH_DEVICES: (branchId: string) => `/owner/business/branches/${branchId}/devices`,
  OWNER_BUSINESS_DEVICES: '/owner/business/devices',
  OWNER_BUSINESS_DEVICE_LOCK: (deviceId: string) => `/owner/business/devices/${deviceId}/lock`,
  OWNER_BUSINESS_SETTINGS: '/owner/business/settings',

  /* Config / reference data */
  CONFIG_RATES: '/config/rates',
  CONFIG_PUBLIC: '/config/public',
  CONFIG_REF: '/config/ref',
  REF_CALL_REASONS: '/ref/call-reasons',
  OWNER_CALL_REASONS: '/owner/call-reasons',
  OWNER_CALL_REASON: (id: string) => `/owner/call-reasons/${id}`,
  REF_BANKS: '/ref/banks',

  /* Tax */
  OWNER_TAXES: '/owner/taxes',
  OWNER_TAX: (id: string) => `/owner/taxes/${id}`,
  OWNER_TAX_PREVIEW: '/owner/taxes/preview',

  /* Menu — guest menu, authoring, kitchen board */
  GUEST_MENU: (tableToken: string) => `/menu/${tableToken}`,
  OWNER_MENU_GROUPS: '/owner/menu-groups',
  OWNER_MENU_GROUP: (id: string) => `/owner/menu-groups/${id}`,
  OWNER_MENU_GROUP_CATEGORIES: (id: string) => `/owner/menu-groups/${id}/categories`,
  OWNER_MENU_GROUP_ITEMS: (id: string) => `/owner/menu-groups/${id}/items`,
  OWNER_MENU_ITEM: (itemId: string) => `/owner/items/${itemId}`,
  KITCHEN_MENU: '/kitchen/menu',
  // GAP 2: full named item list + per-size/add-on state for the kitchen 86-board.
  KITCHEN_ITEMS: '/kitchen/items',
  KITCHEN_AVAILABILITY: '/kitchen/availability',

  /* Order — guest order, register, kitchen tickets, sessions */
  GUEST_ORDER: (tableToken: string) => `/orders/${tableToken}`,
  /** FLAG-23: real guest-initiated charge — creates a pending PaymentRow so the provider webhook
   * (real or mock) has something to find and actually flip the order to paid. */
  GUEST_ORDER_PAY: (tableToken: string) => `/orders/${tableToken}/pay`,
  ORDER_TRACK: (ref: string) => `/orders/ref/${ref}/track`,
  /** FLAG-17: owner's cross-branch, date-filterable, cursor-paginated sales archive. */
  OWNER_ORDERS: '/owner/orders',
  STAFF_ORDER: (id: string) => `/staff/orders/${id}`,
  STAFF_ORDER_SERVE: (id: string) => `/staff/orders/${id}/serve`,
  STAFF_ORDER_VOID: (id: string) => `/staff/orders/${id}/void`,
  STAFF_ORDER_BUMP_PREP: (id: string) => `/staff/orders/${id}/bump-prep`,
  STAFF_BRANCH_ORDERS: (branchId: string) => `/staff/branches/${branchId}/orders`,
  // GAP 5: pass ?status= — omitted/'active' (default, not-ready), 'ready', or 'all'.
  STAFF_BRANCH_TICKETS: (branchId: string) => `/staff/branches/${branchId}/tickets`,
  STAFF_BRANCH_SESSIONS: (branchId: string) => `/staff/branches/${branchId}/sessions`,
  // GAP 9: occupied-table floor plan (ownership, seated count, open-order count).
  STAFF_BRANCH_FLOOR: (branchId: string) => `/staff/branches/${branchId}/floor`,
  // GAP 7: kitchen stations for the branch.
  STAFF_BRANCH_STATIONS: (branchId: string) => `/staff/branches/${branchId}/stations`,
  STAFF_STATION: (stationId: string) => `/staff/stations/${stationId}`,
  STAFF_TICKET: (ticketId: string) => `/staff/tickets/${ticketId}`,
  STAFF_TICKET_START: (ticketId: string) => `/staff/tickets/${ticketId}/start`,
  STAFF_TICKET_READY: (ticketId: string) => `/staff/tickets/${ticketId}/ready`,
  STAFF_TICKET_LINE_DONE: (ticketId: string, lineId: string) =>
    `/staff/tickets/${ticketId}/lines/${lineId}/done`,
  // GAP 7: route (or clear, with stationId: null) a ticket to a station.
  STAFF_TICKET_STATION: (ticketId: string) => `/staff/tickets/${ticketId}/station`,
  STAFF_SESSION: (sessionId: string) => `/staff/sessions/${sessionId}`,
  STAFF_SESSION_CLOSE: (sessionId: string) => `/staff/sessions/${sessionId}/close`,
  // GAP 9: floor actions — assign/clear the owning waiter, set the guest count.
  STAFF_SESSION_ASSIGN: (sessionId: string) => `/staff/sessions/${sessionId}/assign`,
  STAFF_SESSION_SEATED: (sessionId: string) => `/staff/sessions/${sessionId}/seated`,

  /* Call — waiter calls (guest + staff) */
  GUEST_CALL: (tableToken: string) => `/calls/${tableToken}`,
  CALL_TRACK: (id: string) => `/calls/track/${id}`,
  CALL_TRACK_CANCEL: (id: string) => `/calls/track/${id}/cancel`,
  STAFF_CALL: (id: string) => `/staff/calls/${id}`,
  STAFF_CALL_ACCEPT: (id: string) => `/staff/calls/${id}/accept`,
  STAFF_CALL_PASS: (id: string) => `/staff/calls/${id}/pass`,
  STAFF_CALL_DONE: (id: string) => `/staff/calls/${id}/done`,
  STAFF_CALL_CANCEL: (id: string) => `/staff/calls/${id}/cancel`,
  STAFF_BRANCH_CALLS: (branchId: string) => `/staff/branches/${branchId}/calls`,
  STAFF_KITCHEN_CALL_WAITER: '/staff/kitchen/call-waiter',

  /* Shift — my shift + owner scheduling */
  STAFF_SHIFT: '/staff/shift',
  STAFF_SHIFT_START: '/staff/shift/start',
  STAFF_SHIFT_BREAK: '/staff/shift/break',
  STAFF_SHIFT_RESUME: '/staff/shift/resume',
  STAFF_SHIFT_END: '/staff/shift/end',
  // GAP 10: who else is on shift right now — for the break-cover and hand-off pickers.
  STAFF_BRANCH_ROSTER: (branchId: string) => `/staff/branches/${branchId}/roster`,
  OWNER_SCHEDULE: '/owner/schedule',
  OWNER_SCHEDULE_ITEM: (id: string) => `/owner/schedule/${id}`,
  OWNER_BRANCH_SCHEDULE: (branchId: string) => `/owner/branches/${branchId}/schedule`,

  /* Payment — staff charge/cash/refund + webhooks */
  STAFF_PAYMENT_CHARGE: '/staff/payments/charge',
  STAFF_PAYMENT_CASH: '/staff/payments/cash',
  STAFF_PAYMENT: (id: string) => `/staff/payments/${id}`,
  STAFF_PAYMENT_REFUND: '/staff/payments/refund',
  STAFF_ORDER_PAYMENTS: (orderId: string) => `/staff/orders/${orderId}/payments`,
  WEBHOOK_PAYSHIGA: '/webhooks/payshiga',
  WEBHOOK_PAYSTACK: '/webhooks/paystack',
  WEBHOOK_MOCK: '/webhooks/mock',

  /* Subscription — plans + owner billing */
  PLANS: '/plans',
  OWNER_BILLING: '/owner/billing',
  OWNER_BILLING_PLAN: '/owner/billing/plan',
  /** FLAG-02: hosted add-card session — launch the returned hostedUrl, or (dev mock only) use the
   * synchronous authRef straight away, then POST OWNER_BILLING_CARD to store it. */
  OWNER_BILLING_CARD_INITIATE: '/owner/billing/card/initiate',
  OWNER_BILLING_CARD: '/owner/billing/card',
  OWNER_BILLING_CANCEL: '/owner/billing/cancel',
  OWNER_BILLING_PAUSE: '/owner/billing/pause',
  OWNER_BILLING_RESUME: '/owner/billing/resume',
  OWNER_BILLING_INVOICES: '/owner/billing/invoices',
  OWNER_BILLING_INVOICE: (id: string) => `/owner/billing/invoices/${id}`,

  /* Payout — owner withdrawals + bank reference */
  OWNER_PAYOUTS: '/owner/payouts',
  OWNER_PAYOUT: (id: string) => `/owner/payouts/${id}`,
  OWNER_PAYOUT_APPROVE: (id: string) => `/owner/payouts/${id}/approve`,
  OWNER_PAYOUT_REJECT: (id: string) => `/owner/payouts/${id}/reject`,
  OWNER_PAYOUT_BALANCE: '/owner/payout-balance',
  OWNER_PAYOUT_ACCOUNTS: '/owner/payout-accounts',
  OWNER_PAYOUT_ACCOUNT_DEFAULT: (id: string) => `/owner/payout-accounts/${id}/default`,
  OWNER_RESOLVE_ACCOUNT: '/owner/resolve-account',

  /* Table — tables & QR + scan analytics */
  OWNER_TABLES: '/owner/tables',
  OWNER_TABLE: (id: string) => `/owner/tables/${id}`,
  OWNER_TABLE_PAUSE: (id: string) => `/owner/tables/${id}/pause`,
  OWNER_TABLE_RESUME: (id: string) => `/owner/tables/${id}/resume`,
  OWNER_TABLE_MENU_GROUPS: (id: string) => `/owner/tables/${id}/menu-groups`,
  OWNER_TABLE_QR: (id: string) => `/owner/tables/${id}/qr`,
  OWNER_TABLE_SCANS: (id: string) => `/owner/tables/${id}/scans`,
  TABLE_SCAN: (token: string) => `/t/${token}/scan`,
  // GAP 3: staff-reachable table list (take-orders) for real labels on Kitchen/Waiter boards.
  STAFF_BRANCH_TABLES: (branchId: string) => `/staff/branches/${branchId}/tables`,

  /** FLAG-14: presigned upload target; kind/contentType/filename in, uploadUrl+publicUrl out. */
  OWNER_UPLOADS: '/owner/uploads',

  /* AI-Snap — menu extraction */
  OWNER_AISNAP_JOBS: '/owner/aisnap/jobs',
  OWNER_AISNAP_JOB: (id: string) => `/owner/aisnap/jobs/${id}`,
  OWNER_AISNAP_JOB_PUBLISH: (id: string) => `/owner/aisnap/jobs/${id}/publish`,

  /* Report — owner read-only roll-ups */
  OWNER_REPORTS_SUMMARY: '/owner/reports/summary',
  /** FLAG-21: period summary alongside the preceding equal-length window + signed % deltas. */
  OWNER_REPORTS_SUMMARY_COMPARE: '/owner/reports/summary/compare',
  OWNER_REPORTS_SALES: '/owner/reports/sales',
  /** FLAG-21: per-item sales breakdown, best-selling first (`?top=N` caps the list). */
  OWNER_REPORTS_SALES_ITEMS: '/owner/reports/sales/items',
  OWNER_REPORTS_PAYMENTS: '/owner/reports/payments',
  OWNER_REPORTS_WAITER_CALLS: '/owner/reports/waiter-calls',
  /** FLAG-21: by-waiter + by-reason breakdown. */
  OWNER_REPORTS_WAITER_CALLS_BREAKDOWN: '/owner/reports/waiter-calls/breakdown',
} as const
