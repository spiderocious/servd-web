type RouteNode = {
  absPath: string;
  relativePath: string;
};

function route(path: string, base = ""): RouteNode {
  return {
    absPath: base ? `${base}/${path}` : `/${path}`,
    relativePath: path,
  };
}

const ONBOARDING_BASE = "/onboarding";
const OWNER_BASE = "/owner";
const KITCHEN_BASE = "/kitchen";
const WAITER_BASE = "/waiter";

export const ROUTES = {
  ROOT: { absPath: "/", relativePath: "/" },

  ONBOARDING: {
    ROOT: route("onboarding"),
    SIGN_UP: route("sign-up", ONBOARDING_BASE),
    PLAN_SELECTION: route("plan", ONBOARDING_BASE),
    CHECKOUT: route("checkout", ONBOARDING_BASE),
    LOGIN: route("login", ONBOARDING_BASE),
    ENTER_CODE: route("enter-code", ONBOARDING_BASE),
    ROLE_SELECTION: route("role", ONBOARDING_BASE),
  },

  OWNER: {
    ROOT: route("owner"),
    DASHBOARD: route("dashboard", OWNER_BASE),
    ORDERS: route("orders", OWNER_BASE),
    MENU: route("menu", OWNER_BASE),
    MENU_CATEGORIES: route("menu/categories", OWNER_BASE),
    MENU_ADDONS: route("menu/add-ons", OWNER_BASE),
    MENU_ITEM: route("menu/:itemId", OWNER_BASE),
    MENU_ADD: route("menu/add", OWNER_BASE),
    MENU_ADD_MANUAL: route("menu/add/manual", OWNER_BASE),
    MENU_AI_SNAP: route("menu/ai-snap", OWNER_BASE),
    MENU_AI_SNAP_PHOTOS: route("menu/ai-snap/photos", OWNER_BASE),
    MENU_AI_SNAP_PROCESSING: route("menu/ai-snap/processing", OWNER_BASE),
    MENU_AI_SNAP_REVIEW: route("menu/ai-snap/review", OWNER_BASE),
    MENU_GROUP: route("menu/:groupId", OWNER_BASE),
    MENU_GROUP_CATEGORIES: route("menu/:groupId/categories", OWNER_BASE),
    MENU_GROUP_ADDONS: route("menu/:groupId/add-ons", OWNER_BASE),
    TABLES: route("tables", OWNER_BASE),
    WAITER_CALLS: route("waiter-calls", OWNER_BASE),
    REPORTS: route("reports", OWNER_BASE),
    REPORTS_SALES: route("reports/sales", OWNER_BASE),
    REPORTS_ORDERS: route("reports/orders", OWNER_BASE),
    REPORTS_PAYMENTS: route("reports/payments", OWNER_BASE),
    REPORTS_WAITER_CALLS: route("reports/waiter-calls", OWNER_BASE),
    SETTINGS: route("settings", OWNER_BASE),
    SETTINGS_PREFERENCES: route("settings/preferences", OWNER_BASE),
    SETTINGS_TAXES: route("settings/taxes", OWNER_BASE),
    SETTINGS_BILLING: route("settings/billing", OWNER_BASE),
    SETTINGS_STAFF: route("settings/staff", OWNER_BASE),
    SETTINGS_SECURITY: route("settings/security", OWNER_BASE),
    SETTINGS_AUDIT: route("settings/audit-log", OWNER_BASE),
    SETTINGS_ROLES: route("settings/roles", OWNER_BASE),
    SETTINGS_ROLE_NEW: route("settings/roles/new", OWNER_BASE),
    SETTINGS_ROLE: route("settings/roles/:roleId", OWNER_BASE),
    SETTINGS_ROLE_EDIT: route("settings/roles/:roleId/edit", OWNER_BASE),
    SETTINGS_STAFF_INVITE: route("settings/staff/invite", OWNER_BASE),
    SETTINGS_BILLING_PLAN: route("settings/billing/plan", OWNER_BASE),
    BILLING: route("billing", OWNER_BASE),
    STAFF: route("staff", OWNER_BASE),
    BRANCHES: route("branches", OWNER_BASE),
    PAYOUTS: route("payouts", OWNER_BASE),
    PAYOUT_REQUESTS: route("payouts/requests", OWNER_BASE),
    PAYOUT_ACCOUNTS: route("payouts/accounts", OWNER_BASE),
    PAYOUT_DETAIL: route("payouts/requests/:payoutId", OWNER_BASE),
  },

  KITCHEN: {
    ROOT: route("kitchen"),
    DISPLAY: route("display", KITCHEN_BASE),
    MENU: route("menu", KITCHEN_BASE),
    DASHBOARD: route("dashboard", KITCHEN_BASE),
    ORDERS: route("orders", KITCHEN_BASE),
    CALLS: route("calls", KITCHEN_BASE),
  },

  WAITER: {
    ROOT: route("waiter"),
    ORDERS: route("orders", WAITER_BASE),
    CALLS: route("calls", WAITER_BASE),
    TABLES: route("tables", WAITER_BASE),
    TABLE_DETAIL: route("tables/:tableId", WAITER_BASE),
    ME: route("me", WAITER_BASE),
    LOGIN: route("login", WAITER_BASE),
  },

  CUSTOMER: {
    // The real guest entry point: QR -> /t/:token (QR_LANDING) -> redirected here with the same
    // token, which is used as-is for GET /menu/:tableToken, POST /orders/:tableToken and
    // POST /calls/:tableToken (the backend uses one token for all three, see notice.md).
    MENU: { absPath: "/customer/menu/:tableToken", relativePath: "customer/menu/:tableToken" },
  },

  // The owner's table QR encodes <GUEST_BASE_URL>/t/<token> (table.service.go). This app must
  // resolve that path into the real customer menu route carrying the same token — see notice.md.
  QR_LANDING: { absPath: "/t/:token", relativePath: "t/:token" },

  MOCK_CHECKOUT: { absPath: "/mock-checkout", relativePath: "mock-checkout" },

  DESIGN_SYSTEM: { absPath: "/design-system", relativePath: "design-system" },
} as const;
