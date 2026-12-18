/** `GET /owner/permissions` entry (flat catalogue, no grouping — grouping is presentational, see
 * team-data.ts's PERMISSION_GROUPS, keyed by the same `key` values). */
export interface PermissionItem {
  key: string
  label: string
}

/** `role.kind` values (FLAG-25 round 2). `owner` is the single immutable full-access role created
 * at signup; `builtin` are the four seeded presets (Manager/Cashier/Kitchen/Waiter) — also
 * immutable server-side (`PATCH` returns `SV-AUTH-ERR-0110`), and don't count against the
 * custom-role cap; `custom` is anything the owner creates via `POST /owner/roles`. Note: no
 * hyphen in `"builtin"` — a stale mock used `"built-in"`. */
export type RoleKind = 'owner' | 'builtin' | 'custom'

/** `GET/POST/PATCH /owner/roles[/:id]` response. No `description` field on the wire — built-in
 * descriptions are sourced from the frontend's own `team-data.ts` keyed by role name; custom roles
 * have no description at all (the UI doesn't collect one, matching the real create/edit form). */
export interface RoleView {
  id: string
  name: string
  kind: RoleKind
  permissions: string[]
  branchOnly: boolean
}

/** `POST /owner/roles` and `PATCH /owner/roles/:id` body. Creates (POST) or edits (PATCH) a
 * `custom` role only — both reject `owner`/`builtin` targets with `SV-AUTH-ERR-0110` (same code
 * the custom-role-cap-exceeded case on POST uses; distinguish by which call you made). */
export interface RoleInput {
  name: string
  permissions: string[]
  branchOnly: boolean
}

/** `GET/POST /owner/staff` response — the safe projection of a user row, same shape `GET /auth/me`
 * returns. The business's own owner is excluded from `GET /owner/staff`'s list (staff roster only).
 * No `branch`/avatar-tone/`lastActive` fields — those were mock-only presentation; `homeBranchId`
 * is the one real per-branch fact available, and must be resolved to a branch name client-side. */
export interface StaffView {
  id: string
  businessId: string
  name: string
  email: string | null
  phone: string | null
  status: string
  roleId: string | null
  permissions: string[]
  homeBranchId: string | null
  createdAt: string
}

/** `POST /owner/staff` body. Login is OTP-by-email, so creating the user IS the whole invite —
 * there is no separate accept-invite step and no "passcode-only, no email" path: `email` is
 * always required and validated server-side (`SV-AUTH-ERR-0108` if already taken by any
 * business). `pin` is optional and layers a shared-device passcode on top of OTP login — it never
 * replaces it. `roleId` must not be the business's owner role (`SV-AUTH-ERR-0114`). */
export interface StaffInput {
  name: string
  email: string
  phone?: string
  roleId: string
  homeBranchId?: string
  pin?: string
}
