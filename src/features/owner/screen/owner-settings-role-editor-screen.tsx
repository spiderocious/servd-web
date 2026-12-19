import { useEffect, useId, useRef, useState } from "react";
import {
  Navigate,
  useNavigate,
  useParams,
  useSearchParams,
} from "react-router-dom";
import { ROUTES } from "@shared/constants/routes";
import { cn } from "@shared/utils/cn";
import { useToast } from "@shared/context/toast-context";
import { useAuth } from "@shared/context/auth-context";
import { ApiError } from "@shared/types/api-error";
import { resolveError } from "@shared/api/codes";
import chevronDown16 from "@ui/assets/settings/chevron-down-16.svg";
import optionCheck from "@ui/assets/branch-switcher/check.svg";
import fullAccess18 from "@ui/assets/settings/full-access-18.svg";
import fullAccess22 from "@ui/assets/settings/full-access-22.svg";
import branch18 from "@ui/assets/settings/branch-18.svg";
import info18 from "@ui/assets/settings/info-18.svg";
import alertX22 from "@ui/assets/settings/alert-x-22.svg";
import { ALL_PERMISSIONS, createRole, updateRole, useTeam } from "./settings/team-data";
import type { PermissionId } from "./settings/team-data";
import {
  ChangeList,
  ConfirmModal,
  PermissionTables,
  RoleBanner,
  RoleButton,
  RoleHeading,
  RolePage,
  TOTAL_PERMISSIONS,
  ToggleTile,
  namesSummary,
  peopleLabel,
  PERMISSION_NAME,
} from "./settings/roles-shared";
import { rolePath } from "./settings/roles-tab";

const inputCls =
  "h-[40px] w-full rounded-[8px] border border-[var(--color-border-subtle)] bg-[var(--color-panel-bg)] px-[12px] text-[14px] leading-[20px] tracking-[-0.056px] text-[var(--color-text-primary)] outline-none placeholder:text-[var(--color-text-muted)] focus-visible:border-[1.5px] focus-visible:border-[var(--color-brand-primary)] focus-visible:px-[11.5px]";
const labelCls =
  "text-[14px] font-medium leading-[20px] tracking-[-0.056px] text-[var(--color-text-primary)]";

const sameSet = (a: PermissionId[], b: PermissionId[]) =>
  a.length === b.length && a.every((p) => b.includes(p));

/* ── "Start from" select (dropdown 4119:49645) ───────────── */

function StartFromSelect({
  value,
  options,
  onChange,
}: {
  value: string;
  options: { id: string; label: string; description: string }[];
  onChange: (id: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const ref = useRef<HTMLDivElement>(null);
  const listId = useId();
  const current = options.find((o) => o.id === value) ?? options[0]!;

  useEffect(() => {
    if (!open) return;
    setActive(
      Math.max(
        0,
        options.findIndex((o) => o.id === value),
      ),
    );
    const onDown = (e: MouseEvent) =>
      !ref.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [open, options, value]);

  const pick = (i: number) => {
    onChange(options[i]!.id);
    setOpen(false);
  };

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        id="role-start-from"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        onClick={() => setOpen((o) => !o)}
        onKeyDown={(e) => {
          if (!open && (e.key === "ArrowDown" || e.key === "ArrowUp")) {
            e.preventDefault();
            setOpen(true);
            return;
          }
          if (!open) return;
          if (e.key === "Escape") {
            e.preventDefault();
            setOpen(false);
          } else if (e.key === "ArrowDown") {
            e.preventDefault();
            setActive((a) => Math.min(options.length - 1, a + 1));
          } else if (e.key === "ArrowUp") {
            e.preventDefault();
            setActive((a) => Math.max(0, a - 1));
          } else if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            pick(active);
          }
        }}
        aria-activedescendant={open ? `${listId}-${active}` : undefined}
        className={cn(
          "flex h-[40px] w-full items-center gap-[8px] rounded-[8px] bg-[var(--color-panel-bg)] text-left outline-none",
          open
            ? "border-[1.5px] border-[var(--color-brand-primary)] px-[11.5px]"
            : "border border-[var(--color-border-subtle)] px-[12px] focus-visible:border-[1.5px] focus-visible:border-[var(--color-brand-primary)] focus-visible:px-[11.5px]",
        )}
      >
        <span className="flex-1 truncate text-[14px] leading-[20px] tracking-[-0.056px] text-[var(--color-text-primary)]">
          {current.id === "blank" ? "Blank, no permissions" : current.label}
        </span>
        <img
          src={chevronDown16}
          alt=""
          aria-hidden="true"
          className="size-[16px] shrink-0"
        />
      </button>
      {open ? (
        <ul
          id={listId}
          role="listbox"
          aria-label="Start from"
          className="absolute left-0 right-0 top-[calc(100%+6px)] z-30 flex flex-col gap-[2px] rounded-[12px] border border-[var(--color-border-subtle)] bg-[var(--color-panel-bg)] p-[6px] shadow-[0px_8px_24px_0px_#0000001f]"
        >
          {options.map((o, i) => {
            const selected = o.id === value;
            return (
              <li
                key={o.id}
                id={`${listId}-${i}`}
                role="option"
                aria-selected={selected}
                onMouseEnter={() => setActive(i)}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => pick(i)}
                className={cn(
                  "flex cursor-pointer items-center gap-[10px] rounded-[8px] px-[10px] py-[8px]",
                  (selected || active === i) && "bg-[#ececea]",
                )}
              >
                <span className="flex min-w-0 flex-1 flex-col gap-px">
                  <span
                    className={cn(
                      "text-[14px] leading-[20px] text-[var(--color-text-primary)]",
                      selected ? "font-semibold" : "font-medium",
                    )}
                  >
                    {o.label}
                  </span>
                  <span className="text-[12px] leading-[16px] text-[var(--color-text-muted)]">
                    {o.description}
                  </span>
                </span>
                {selected ? (
                  <img
                    src={optionCheck}
                    alt=""
                    aria-hidden="true"
                    className="size-[16px] shrink-0"
                  />
                ) : null}
              </li>
            );
          })}
        </ul>
      ) : null}
    </div>
  );
}

/* ── Screen ──────────────────────────────────────────────── */

/**
 * @figma-screen Owner · Settings · Role editor (new / edit role)
 * @figma-node   2222:17164
 * @figma-url    https://www.figma.com/design/dsroCp3uKgv0ksHAbiB2en/Servd?node-id=2222-17164
 * @figma-verified 2026-12-18
 * @route /owner/settings/roles/new  and  /owner/settings/roles/:roleId/edit
 * @figma-note The create/edit-role flow. Figma section "Servd · Role creation" (2222:17163): blank
 *   2222:17164, start-from-open 2222:17471, errors 2222:17814, dependencies 2222:18130,
 *   full-access-confirm 2223:17762, discard-changes 2223:17967, custom-role-limit 2224:18732. Wired
 *   to real /owner/roles (NOTE-42; stale-useState + canManage bugs fixed there).
 */
export function OwnerSettingsRoleEditorScreen() {
  const { roleId } = useParams();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { toast } = useToast();
  const { roles, staff, loading, refetch } = useTeam();
  const { user } = useAuth();

  const isNew = !roleId;
  const existing = roles.find((r) => r.id === roleId);

  // Viewer: the signed-in user by default — they're the owner unless `?viewer=<staffId>` previews
  // the screen as someone else (e.g. a waiter without "Manage staff"). The signed-in user's own
  // role/permissions come straight off the session (GET /auth/me), not the staff roster — the
  // roster never includes the owner (GET /owner/staff excludes them), so looking the owner up
  // there always failed.
  const previewing = staff.find((s) => s.id === params.get("viewer"));
  const canManage = !previewing
    ? true
    : !!roles.find((r) => r.id === previewing.roleId)?.permissions.includes("manage-staff");
  const ownerName = user?.name ?? "the owner";

  const [name, setName] = useState(existing?.name ?? "");
  const [startFrom, setStartFrom] = useState("blank");
  const [perms, setPerms] = useState<PermissionId[]>(
    (existing?.permissions as PermissionId[] | undefined) ?? [],
  );
  const [branchOnly, setBranchOnly] = useState(existing?.branchOnly ?? false);
  const [nameTried, setNameTried] = useState(false);
  const [confirmFull, setConfirmFull] = useState(false);
  const [confirmLeave, setConfirmLeave] = useState(false);
  const [confirmUpdate, setConfirmUpdate] = useState(false);
  const [saving, setSaving] = useState(false);

  // `existing` is undefined on first render (roles load async) — sync form state in once it
  // arrives. Keyed on existing.id so a later refetch (e.g. after Save) doesn't clobber live edits.
  const syncedFor = useRef<string | null>(null);
  useEffect(() => {
    if (!existing || syncedFor.current === existing.id) return;
    syncedFor.current = existing.id;
    setName(existing.name);
    setPerms((existing.permissions as PermissionId[]) ?? []);
    setBranchOnly(!!existing.branchOnly);
  }, [existing]);

  if (!loading && !isNew && !existing) {
    return <Navigate to={ROUTES.OWNER.SETTINGS_ROLES.absPath} replace />;
  }
  if (!isNew && !existing) return null;

  const isImmutable = existing?.kind === "owner" || existing?.kind === "builtin";
  const readOnly = isImmutable || !canManage;
  const editableDetails = isNew || existing?.kind === "custom";
  const members = existing ? staff.filter((s) => s.roleId === existing.id) : [];
  const fullAccess = perms.length === TOTAL_PERMISSIONS;

  const copySources = roles.filter((r) => r.kind === "builtin");
  const startOptions = [
    { id: "blank", label: "Blank", description: "No permissions turned on" },
    ...copySources.map((r) => ({
      id: r.id,
      label: `Copy of ${r.name}`,
      description: `${r.permissions.length} of ${TOTAL_PERMISSIONS} permissions`,
    })),
  ];

  const trimmedName = name.trim();
  const nameTaken = roles.some(
    (r) =>
      r.id !== existing?.id &&
      r.name.toLowerCase() === trimmedName.toLowerCase(),
  );
  const nameError = !trimmedName
    ? "Give this role a name"
    : nameTaken
      ? `There's already a role called ${trimmedName}`
      : null;

  const existingPerms = (existing?.permissions as PermissionId[] | undefined) ?? [];

  const dirty = isNew
    ? trimmedName !== "" || perms.length > 0
    : !!existing &&
      (!sameSet(perms, existingPerms) ||
        branchOnly !== !!existing.branchOnly ||
        trimmedName !== existing.name);

  const added = existing
    ? perms.filter((p) => !existingPerms.includes(p))
    : [];
  const removed = existing
    ? existingPerms.filter((p) => !perms.includes(p))
    : [];

  const leave = () =>
    navigate(
      existing ? rolePath(existing.id) : ROUTES.OWNER.SETTINGS_ROLES.absPath,
    );

  function onCancel() {
    if (isNew && dirty) setConfirmLeave(true);
    else leave();
  }

  function save() {
    if (editableDetails && nameError) {
      setNameTried(true);
      document.getElementById("role-name")?.focus();
      return;
    }
    if (isNew) {
      void doCreate();
      return;
    }
    if (members.length > 0 && (added.length > 0 || removed.length > 0)) {
      setConfirmUpdate(true);
      return;
    }
    void commit();
  }

  async function doCreate() {
    if (saving) return;
    setSaving(true);
    try {
      const role = await createRole({ name: trimmedName, permissions: perms, branchOnly });
      await refetch();
      toast(`${role.name} created`, "success");
      navigate(rolePath(role.id));
    } catch (err) {
      toast(err instanceof ApiError ? resolveError(err).message : "Could not create the role.", "error");
    } finally {
      setSaving(false);
    }
  }

  async function commit() {
    if (!existing || saving) return;
    setSaving(true);
    try {
      await updateRole(existing.id, {
        name: editableDetails ? trimmedName : existing.name,
        permissions: perms,
        branchOnly,
      });
      await refetch();
      setConfirmUpdate(false);
      toast(`${editableDetails ? trimmedName : existing.name} updated`, "success");
      navigate(rolePath(existing.id));
    } catch (err) {
      toast(err instanceof ApiError ? resolveError(err).message : "Could not save the role.", "error");
    } finally {
      setSaving(false);
    }
  }

  const title = isNew ? "New role" : existing!.name;
  const subtitle = isNew
    ? "Custom role · No one assigned yet"
    : `${peopleLabel(members.length)}${members.length ? ` · ${namesSummary(members.map((m) => m.name))}` : ""}`;
  const changeVerb =
    removed.length > 0 && added.length > 0
      ? "will have their access changed"
      : removed.length > 0
        ? `will lose ${removed.map((p) => `“${PERMISSION_NAME[p]}”`).join(", ")}`
        : `will get ${added.map((p) => `“${PERMISSION_NAME[p]}”`).join(", ")}`;

  return (
    <RolePage crumb={isNew ? "New role" : existing!.name}>
      <RoleHeading title={title} subtitle={subtitle}>
        {readOnly ? (
          <RoleButton onClick={leave}>Back to role</RoleButton>
        ) : (
          <>
            <RoleButton onClick={onCancel}>Cancel</RoleButton>
            <RoleButton
              variant="primary"
              disabled={saving || (isNew ? !trimmedName || perms.length === 0 : !dirty)}
              onClick={save}
            >
              {saving ? "Saving…" : isNew ? "Create role" : "Save changes"}
            </RoleButton>
          </>
        )}
      </RoleHeading>

      {existing?.kind === "owner" ? (
        <RoleBanner icon={info18}>
          The Owner role always has every permission, including billing, payouts
          and deleting the restaurant, so it can't be edited. To hand it over,
          transfer ownership in Security.
        </RoleBanner>
      ) : existing?.kind === "builtin" ? (
        <RoleBanner icon={info18}>
          Built-in roles like {existing.name} can't be edited. Create a custom role to start from
          a copy of it instead.
        </RoleBanner>
      ) : !canManage ? (
        <RoleBanner icon={info18}>
          You can see this role but not change it. Ask the owner, {ownerName},
          for the “Manage staff” permission.
        </RoleBanner>
      ) : null}

      {editableDetails && !readOnly ? (
        <div className="flex w-full flex-col gap-[16px] rounded-[16px] border border-[var(--color-border-subtle)] bg-[var(--color-panel-bg)] p-[20px]">
          <div className="flex w-full flex-col gap-[16px] sm:flex-row">
            <div className="flex flex-1 flex-col gap-[6px]">
              <label htmlFor="role-name" className={labelCls}>
                Role name
              </label>
              <input
                id="role-name"
                value={name}
                maxLength={40}
                autoComplete="off"
                placeholder="e.g. Supervisor"
                aria-invalid={nameTried && !!nameError}
                aria-describedby={
                  nameTried && nameError ? "role-name-error" : undefined
                }
                onChange={(e) => setName(e.target.value)}
                onBlur={() => trimmedName && setNameTried(true)}
                className={cn(
                  inputCls,
                  nameTried && nameError && "border-[var(--color-text-danger)]",
                )}
              />
              {nameTried && nameError ? (
                <p
                  id="role-name-error"
                  className="text-[13px] leading-[18px] text-[var(--color-text-danger)]"
                >
                  {nameError}
                </p>
              ) : null}
            </div>
            {isNew ? (
              <div className="flex flex-1 flex-col gap-[6px]">
                <label htmlFor="role-start-from" className={labelCls}>
                  Start from
                </label>
                <StartFromSelect
                  value={startFrom}
                  options={startOptions}
                  onChange={(id) => {
                    setStartFrom(id);
                    const src = roles.find((r) => r.id === id);
                    setPerms(src ? [...(src.permissions as PermissionId[])] : []);
                    setBranchOnly(src ? !!src.branchOnly : false);
                  }}
                />
              </div>
            ) : null}
          </div>
        </div>
      ) : null}

      {!readOnly ? (
        <p
          aria-live="polite"
          className="text-[13px] font-medium leading-[18px] text-[var(--color-text-muted)]"
        >
          {perms.length} of {TOTAL_PERMISSIONS} permissions on
        </p>
      ) : null}

      <ToggleTile
        icon={fullAccess18}
        title="Full access"
        description="Turn on to give this role every permission below"
        checked={fullAccess}
        disabled={readOnly}
        onCheckedChange={(v) => (v ? setConfirmFull(true) : setPerms([]))}
      />

      <PermissionTables value={perms} onChange={setPerms} readOnly={readOnly} />

      <ToggleTile
        icon={branch18}
        title="Only their branches"
        description="Limit this role to orders, tables and calls in the branches each person is assigned to"
        checked={existing?.kind === "owner" ? true : branchOnly}
        disabled={readOnly}
        onCheckedChange={setBranchOnly}
      />

      <ConfirmModal
        open={confirmFull}
        icon={fullAccess22}
        title={`Give ${trimmedName || title} full access?`}
        body="People with this role will be able to do everything a Manager can, including refunds of any amount and changing staff roles. Billing, payouts and deleting the restaurant stay with the Owner."
        confirmLabel="Turn on full access"
        onCancel={() => setConfirmFull(false)}
        onConfirm={() => {
          setPerms([...ALL_PERMISSIONS]);
          setConfirmFull(false);
        }}
      />

      <ConfirmModal
        open={confirmLeave}
        icon={alertX22}
        title={`Leave without creating ${trimmedName || "this role"}?`}
        body={
          perms.length > 0
            ? `You’ve set ${perms.length} ${perms.length === 1 ? "permission" : "permissions"} for this role. If you leave now, they won’t be saved.`
            : "If you leave now, the name and description won’t be saved."
        }
        cancelLabel="Keep editing"
        confirmLabel="Discard role"
        danger
        onCancel={() => setConfirmLeave(false)}
        onConfirm={() => navigate(ROUTES.OWNER.SETTINGS_ROLES.absPath)}
      />

      <ConfirmModal
        open={confirmUpdate}
        icon={alertX22}
        title={`Update access for ${peopleLabel(members.length)}?`}
        body={`${namesSummary(members.map((m) => m.name))} ${changeVerb} straight away. Anyone signed in sees the change the next time their app refreshes.`}
        extra={<ChangeList added={added} removed={removed} />}
        confirmLabel="Update role"
        confirmDisabled={saving}
        onCancel={() => setConfirmUpdate(false)}
        onConfirm={() => void commit()}
      />
    </RolePage>
  );
}
