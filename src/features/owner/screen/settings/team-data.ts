import { useCallback, useEffect, useState } from "react";
import { apiClient } from "@shared/services/api-client";
import { EP } from "@shared/constants/endpoints";
import { ApiError } from "@shared/types/api-error";
import { resolveError } from "@shared/api/codes";
import type { PermissionItem, RoleInput, RoleView, StaffInput, StaffView } from "@features/owner/types/team";

/* ── Avatars ─────────────────────────────────────────────── */

export type AvatarTone = "green" | "pink" | "blue" | "amber" | "purple";

export const AVATAR: Record<AvatarTone, { bg: string; fg: string }> = {
  green: { bg: "#ddf3e4", fg: "#1b6b3a" },
  pink: { bg: "#fbe1ec", fg: "#a3245a" },
  blue: { bg: "#dce6fb", fg: "#1e3a8a" },
  amber: { bg: "#fcebcf", fg: "#8a5a06" },
  purple: { bg: "#ece6fb", fg: "#5b3fb0" },
};

const AVATAR_TONES: AvatarTone[] = ["green", "pink", "blue", "amber", "purple"];

/** `UserView` has no stored color — pick a stable one from the id so it never changes on refetch. */
export function toneForId(id: string): AvatarTone {
  let hash = 0;
  for (let i = 0; i < id.length; i++) hash = (hash * 31 + id.charCodeAt(i)) >>> 0;
  return AVATAR_TONES[hash % AVATAR_TONES.length]!;
}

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

export type Role = RoleView;

/** `RoleView` has no `description` on the wire (FLAG-29) — these are shown for the 4 seeded
 * builtins only, keyed by name (the backend seeds these exact names, see identity.service.go's
 * builtinRoles()). Custom roles never get a description; the create/edit form doesn't collect
 * one. */
const BUILTIN_DESCRIPTIONS: Record<string, string> = {
  Owner: "Full access to everything, including billing, payouts and deleting the restaurant.",
  Manager: "Everything except managing branches.",
  Cashier: "Payments, bills, refunds and reports.",
  Kitchen: "Kitchen display, ticket status and marking dishes sold out.",
  Waiter: "Table calls, taking orders and serving them.",
};

export function roleDescription(role: Role): string | null {
  return BUILTIN_DESCRIPTIONS[role.name] ?? null;
}

/** The custom-role cap (FLAG-30): a flat 20 per business today, not plan-tiered as the old mock
 * assumed — there's no API to read it, so this mirrors the backend's `maxRoles` default
 * (identity.service.go). `POST /owner/roles` is the real source of truth; this is only used to
 * gray out "Create a custom role" before making a request that would fail anyway. */
export const CUSTOM_ROLE_LIMIT = 20;

/* ── Staff ───────────────────────────────────────────────── */

export type StaffMember = StaffView;

export const roleName = (roles: Role[], id: string | null) =>
  roles.find((r) => r.id === id)?.name ?? "—";

/* ── Store (real fetches — no more client-only mock state) ─ */

interface TeamData {
  roles: Role[];
  staff: StaffMember[];
  permissions: PermissionItem[];
}

/** Loads roles, staff and the permission catalogue together (every Staff/Roles screen needs at
 * least two of the three) and exposes mutators that call the real endpoints then refetch. There's
 * no bulk/patch/delete here because the backend doesn't have those endpoints yet — see FLAG-26
 * (no DELETE role), FLAG-27 (no PATCH staff), FLAG-28 (no bulk role-assign) in flagged.md. */
export function useTeam() {
  const [data, setData] = useState<TeamData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [roles, staff, permissionsRes] = await Promise.all([
        apiClient.get<RoleView[]>(EP.OWNER_ROLES),
        apiClient.get<StaffView[]>(EP.OWNER_STAFF),
        apiClient.get<{ permissions: PermissionItem[] }>(EP.OWNER_PERMISSIONS),
      ]);
      setData({ roles, staff, permissions: permissionsRes.permissions });
    } catch (err) {
      setError(err instanceof ApiError ? resolveError(err).message : "Could not load staff and roles.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return {
    roles: data?.roles ?? [],
    staff: data?.staff ?? [],
    permissions: data?.permissions ?? [],
    loading,
    error,
    refetch: load,
  };
}

export async function createRole(input: RoleInput): Promise<RoleView> {
  return apiClient.post<RoleView>(EP.OWNER_ROLES, input);
}

export async function updateRole(roleId: string, input: RoleInput): Promise<RoleView> {
  return apiClient.patch<RoleView>(EP.OWNER_ROLE(roleId), input);
}

export async function createStaff(input: StaffInput): Promise<StaffView> {
  return apiClient.post<StaffView>(EP.OWNER_STAFF, input);
}
