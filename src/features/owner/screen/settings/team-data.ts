import { useSyncExternalStore } from "react";

/* ── Avatars ─────────────────────────────────────────────── */

export type AvatarTone = "green" | "pink" | "blue" | "amber" | "purple";

export const AVATAR: Record<AvatarTone, { bg: string; fg: string }> = {
  green: { bg: "#ddf3e4", fg: "#1b6b3a" },
  pink: { bg: "#fbe1ec", fg: "#a3245a" },
  blue: { bg: "#dce6fb", fg: "#1e3a8a" },
  amber: { bg: "#fcebcf", fg: "#8a5a06" },
  purple: { bg: "#ece6fb", fg: "#5b3fb0" },
};

export const initials = (name: string) =>
  name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]!.toUpperCase())
    .join("");

/* ── Permissions (role editor 4119:49706) ────────────────── */

export type PermissionId =
  | "take-orders"
  | "table-calls"
  | "mark-served"
  | "edit-orders"
  | "cancel-orders"
  | "collect-payments"
  | "print-bills"
  | "issue-refunds"
  | "sold-out"
  | "edit-menus"
  | "manage-tables"
  | "view-reports"
  | "manage-staff"
  | "manage-branches";

export interface PermissionGroup {
  id: string;
  name: string;
  permissions: {
    id: PermissionId;
    name: string;
    description: string;
    icon: string;
  }[];
}

export const PERMISSION_GROUPS: PermissionGroup[] = [
  {
    id: "floor",
    name: "Floor and orders",
    permissions: [
      {
        id: "take-orders",
        name: "Take orders",
        description: "Place orders for any table in their branch",
        icon: "take-orders",
      },
      {
        id: "table-calls",
        name: "Answer table calls",
        description: "Accept, pass and mark guest calls as done",
        icon: "table-calls",
      },
      {
        id: "mark-served",
        name: "Mark orders as served",
        description: "Close orders once food reaches the table",
        icon: "mark-served",
      },
      {
        id: "edit-orders",
        name: "Edit placed orders",
        description: "Change items after the kitchen has the ticket",
        icon: "edit-orders",
      },
      {
        id: "cancel-orders",
        name: "Cancel orders",
        description: "Void an order and send it back to the kitchen",
        icon: "cancel-orders",
      },
    ],
  },
  {
    id: "payments",
    name: "Payments",
    permissions: [
      {
        id: "collect-payments",
        name: "Collect payments",
        description: "Record cash and confirm transfers at the table",
        icon: "collect-payments",
      },
      {
        id: "print-bills",
        name: "Print bills",
        description: "Print or share the bill with guests",
        icon: "print-bills",
      },
      {
        id: "issue-refunds",
        name: "Issue refunds",
        description: "Refund a paid order, fully or in part",
        icon: "issue-refunds",
      },
    ],
  },
  {
    id: "menus",
    name: "Menus and tables",
    permissions: [
      {
        id: "sold-out",
        name: "Mark dishes sold out",
        description: "Hide a dish for the rest of the day",
        icon: "sold-out",
      },
      {
        id: "edit-menus",
        name: "Edit menus and prices",
        description: "Add, change or remove dishes and add-ons",
        icon: "edit-menus",
      },
      {
        id: "manage-tables",
        name: "Manage tables and QR codes",
        description: "Create tables, pause ordering and print codes",
        icon: "manage-tables",
      },
    ],
  },
  {
    id: "reports",
    name: "Reports and settings",
    permissions: [
      {
        id: "view-reports",
        name: "View reports",
        description: "See sales, waiter calls and payment reports",
        icon: "view-reports",
      },
      {
        id: "manage-staff",
        name: "Manage staff",
        description: "Invite, deactivate and change people’s roles",
        icon: "manage-staff",
      },
      {
        id: "manage-branches",
        name: "Manage branches",
        description: "Add branches and change branch details",
        icon: "manage-branches",
      },
    ],
  },
];

export const ALL_PERMISSIONS: PermissionId[] = PERMISSION_GROUPS.flatMap((g) =>
  g.permissions.map((p) => p.id),
);

/* ── Roles ───────────────────────────────────────────────── */

export interface Role {
  id: string;
  name: string;
  description: string;
  kind: "owner" | "built-in" | "custom";
  permissions: PermissionId[];
  /** Limit to orders, tables and calls in each person's own branches. */
  branchOnly?: boolean;
}

const SEED_ROLES: Role[] = [
  {
    id: "owner",
    name: "Owner",
    description:
      "Full access to everything, including billing, payouts and deleting the restaurant.",
    kind: "owner",
    permissions: ALL_PERMISSIONS,
  },
  {
    id: "manager",
    name: "Manager",
    description:
      "Everything except billing, payouts and deleting the restaurant.",
    kind: "built-in",
    permissions: ALL_PERMISSIONS.filter((p) => p !== "manage-branches"),
  },
  {
    id: "cashier",
    name: "Cashier",
    description: "Payments, bills and refunds up to ₦20,000.",
    kind: "built-in",
    permissions: [
      "collect-payments",
      "print-bills",
      "issue-refunds",
      "mark-served",
      "view-reports",
    ],
  },
  {
    id: "kitchen",
    name: "Kitchen",
    description: "Kitchen display, ticket status and marking dishes sold out.",
    kind: "built-in",
    permissions: ["mark-served", "sold-out"],
    branchOnly: true,
  },
  {
    id: "waiter",
    name: "Waiter",
    description: "Table calls, taking orders and serving them.",
    kind: "built-in",
    permissions: [
      "take-orders",
      "table-calls",
      "mark-served",
      "collect-payments",
      "print-bills",
      "sold-out",
    ],
    branchOnly: true,
  },
  {
    id: "supervisor",
    name: "Supervisor",
    description: "Runs the floor on busy nights.",
    kind: "custom",
    permissions: [
      "take-orders",
      "table-calls",
      "mark-served",
      "edit-orders",
      "cancel-orders",
      "collect-payments",
      "print-bills",
      "issue-refunds",
      "sold-out",
      "view-reports",
    ],
  },
  {
    id: "bartender",
    name: "Bartender",
    description: "Bar orders, tabs and drinks sold out.",
    kind: "custom",
    permissions: ["take-orders", "collect-payments", "print-bills", "sold-out"],
    branchOnly: true,
  },
  {
    id: "head-chef",
    name: "Head chef",
    description: "Kitchen display, prep times and the menu.",
    kind: "custom",
    permissions: ["mark-served", "sold-out", "edit-menus"],
  },
  {
    id: "host",
    name: "Host",
    description: "Seats guests and opens tables.",
    kind: "custom",
    permissions: ["table-calls", "manage-tables"],
    branchOnly: true,
  },
  {
    id: "runner",
    name: "Runner",
    description: "Carries ready orders and marks them served.",
    kind: "custom",
    permissions: ["table-calls", "mark-served"],
    branchOnly: true,
  },
];

/* ── Staff ───────────────────────────────────────────────── */

export type StaffStatus = "active" | "invited" | "disabled";

export interface StaffMember {
  id: string;
  name: string;
  /** Email, or "Passcode only" for kitchen staff without an account. */
  contact: string;
  roleId: string;
  branch: string;
  status: StaffStatus;
  lastActive: string;
  tone: AvatarTone;
}

export const BRANCHES = ["Lekki Phase 1", "Victoria Island", "Ikeja GRA"];

const SEED_STAFF: StaffMember[] = [
  {
    id: "s1",
    name: "Adaeze Okafor",
    contact: "adaeze@peppersoupvilla.ng",
    roleId: "owner",
    branch: "All branches",
    status: "active",
    lastActive: "Now",
    tone: "green",
  },
  {
    id: "s2",
    name: "Tunde Bakare",
    contact: "tunde@peppersoupvilla.ng",
    roleId: "manager",
    branch: "Lekki Phase 1",
    status: "active",
    lastActive: "5 mins ago",
    tone: "pink",
  },
  {
    id: "s3",
    name: "Chioma Eze",
    contact: "chioma@peppersoupvilla.ng",
    roleId: "cashier",
    branch: "Lekki Phase 1",
    status: "active",
    lastActive: "2 hours ago",
    tone: "blue",
  },
  {
    id: "s4",
    name: "Ibrahim Musa",
    contact: "Passcode only",
    roleId: "kitchen",
    branch: "Victoria Island",
    status: "active",
    lastActive: "Yesterday",
    tone: "amber",
  },
  {
    id: "s5",
    name: "Funke Adeyemi",
    contact: "funke.a@gmail.com",
    roleId: "waiter",
    branch: "Lekki Phase 1",
    status: "active",
    lastActive: "Yesterday",
    tone: "purple",
  },
  {
    id: "s6",
    name: "Emeka Obi",
    contact: "emeka.obi@gmail.com",
    roleId: "kitchen",
    branch: "Ikeja GRA",
    status: "invited",
    lastActive: "Sent 2 days ago",
    tone: "green",
  },
  {
    id: "s7",
    name: "Grace Nwosu",
    contact: "grace.n@gmail.com",
    roleId: "waiter",
    branch: "Victoria Island",
    status: "disabled",
    lastActive: "12 Nov",
    tone: "pink",
  },
  {
    id: "s8",
    name: "Bola Ahmed",
    contact: "bola.ahmed@gmail.com",
    roleId: "manager",
    branch: "Victoria Island",
    status: "active",
    lastActive: "1 hour ago",
    tone: "blue",
  },
  {
    id: "s9",
    name: "Ngozi Uche",
    contact: "ngozi.u@gmail.com",
    roleId: "cashier",
    branch: "Victoria Island",
    status: "active",
    lastActive: "3 hours ago",
    tone: "amber",
  },
  {
    id: "s10",
    name: "Yusuf Bello",
    contact: "yusuf.b@gmail.com",
    roleId: "cashier",
    branch: "Ikeja GRA",
    status: "active",
    lastActive: "Today",
    tone: "purple",
  },
  {
    id: "s11",
    name: "Kelechi Nnamdi",
    contact: "Passcode only",
    roleId: "kitchen",
    branch: "Lekki Phase 1",
    status: "active",
    lastActive: "Now",
    tone: "green",
  },
  {
    id: "s12",
    name: "Aisha Lawal",
    contact: "Passcode only",
    roleId: "kitchen",
    branch: "Lekki Phase 1",
    status: "active",
    lastActive: "Now",
    tone: "pink",
  },
  {
    id: "s13",
    name: "Segun Ola",
    contact: "Passcode only",
    roleId: "kitchen",
    branch: "Victoria Island",
    status: "active",
    lastActive: "Today",
    tone: "blue",
  },
  {
    id: "s14",
    name: "Zainab Sani",
    contact: "zainab.s@gmail.com",
    roleId: "waiter",
    branch: "Lekki Phase 1",
    status: "active",
    lastActive: "Now",
    tone: "amber",
  },
  {
    id: "s15",
    name: "David Okon",
    contact: "david.okon@gmail.com",
    roleId: "waiter",
    branch: "Ikeja GRA",
    status: "active",
    lastActive: "Today",
    tone: "purple",
  },
  {
    id: "s16",
    name: "Halima Garba",
    contact: "halima.g@gmail.com",
    roleId: "waiter",
    branch: "Victoria Island",
    status: "active",
    lastActive: "Yesterday",
    tone: "green",
  },
  {
    id: "s17",
    name: "Samuel Etim",
    contact: "samuel.etim@gmail.com",
    roleId: "supervisor",
    branch: "Lekki Phase 1",
    status: "active",
    lastActive: "30 mins ago",
    tone: "pink",
  },
  {
    id: "s18",
    name: "Ifeoma Chukwu",
    contact: "ifeoma.c@gmail.com",
    roleId: "supervisor",
    branch: "Victoria Island",
    status: "active",
    lastActive: "Yesterday",
    tone: "blue",
  },
];

/* ── Store ───────────────────────────────────────────────── */

/** Pro plan allowance. */
export const CUSTOM_ROLE_LIMIT = 5;

interface TeamState {
  roles: Role[];
  staff: StaffMember[];
}

let state: TeamState = { roles: SEED_ROLES, staff: SEED_STAFF };
const listeners = new Set<() => void>();

function emit(next: TeamState) {
  state = next;
  listeners.forEach((l) => l());
}

export function useTeam() {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => state,
  );
}

export const team = {
  get: () => state,
  upsertRole(role: Role) {
    const exists = state.roles.some((r) => r.id === role.id);
    emit({
      ...state,
      roles: exists
        ? state.roles.map((r) => (r.id === role.id ? role : r))
        : [...state.roles, role],
    });
  },
  /** Removes a role and moves everyone on it to `fallbackRoleId`. */
  removeRole(roleId: string, fallbackRoleId: string) {
    emit({
      roles: state.roles.filter((r) => r.id !== roleId),
      staff: state.staff.map((s) =>
        s.roleId === roleId ? { ...s, roleId: fallbackRoleId } : s,
      ),
    });
  },
  addStaff(member: StaffMember) {
    emit({ ...state, staff: [...state.staff, member] });
  },
  updateStaff(id: string, patch: Partial<StaffMember>) {
    emit({
      ...state,
      staff: state.staff.map((s) => (s.id === id ? { ...s, ...patch } : s)),
    });
  },
  removeStaff(id: string) {
    emit({ ...state, staff: state.staff.filter((s) => s.id !== id) });
  },
};

export const roleName = (roles: Role[], id: string) =>
  roles.find((r) => r.id === id)?.name ?? "—";
