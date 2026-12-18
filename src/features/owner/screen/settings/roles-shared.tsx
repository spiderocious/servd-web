import { useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import { createPortal } from "react-dom";
import { Link } from "react-router-dom";
import { ROUTES } from "@shared/constants/routes";
import { cn } from "@shared/utils/cn";
import { Switch } from "@ui/primitives/switch";
import tick12 from "@ui/assets/settings/check-tick-12.svg";
import search14 from "@ui/assets/settings/search-14.svg";
import iconTakeOrders from "@ui/assets/settings/perm/take-orders.svg";
import iconTableCalls from "@ui/assets/settings/perm/table-calls.svg";
import iconMarkServed from "@ui/assets/settings/perm/mark-served.svg";
import iconEditOrders from "@ui/assets/settings/perm/edit-orders.svg";
import iconCancelOrders from "@ui/assets/settings/perm/cancel-orders.svg";
import iconCollect from "@ui/assets/settings/perm/collect-payments.svg";
import iconPrint from "@ui/assets/settings/perm/print-bills.svg";
import iconRefunds from "@ui/assets/settings/perm/issue-refunds.svg";
import iconSoldOut from "@ui/assets/settings/perm/sold-out.svg";
import iconEditMenus from "@ui/assets/settings/perm/edit-menus.svg";
import iconTables from "@ui/assets/settings/perm/manage-tables.svg";
import iconReports from "@ui/assets/settings/perm/view-reports.svg";
import iconStaff from "@ui/assets/settings/perm/manage-staff.svg";
import iconBranches from "@ui/assets/settings/perm/manage-branches.svg";
import { OwnerShell } from "../../layout/owner-shell";
import { AVATAR, PERMISSION_GROUPS, initials } from "./team-data";
import type { PermissionId, Role, StaffMember } from "./team-data";

export const PERMISSION_ICON: Record<PermissionId, string> = {
  "take-orders": iconTakeOrders,
  "table-calls": iconTableCalls,
  "mark-served": iconMarkServed,
  "edit-orders": iconEditOrders,
  "cancel-orders": iconCancelOrders,
  "collect-payments": iconCollect,
  "print-bills": iconPrint,
  "issue-refunds": iconRefunds,
  "sold-out": iconSoldOut,
  "edit-menus": iconEditMenus,
  "manage-tables": iconTables,
  "view-reports": iconReports,
  "manage-staff": iconStaff,
  "manage-branches": iconBranches,
};

export const TOTAL_PERMISSIONS = PERMISSION_GROUPS.reduce(
  (n, g) => n + g.permissions.length,
  0,
);

export const PERMISSION_NAME = Object.fromEntries(
  PERMISSION_GROUPS.flatMap((g) => g.permissions.map((p) => [p.id, p.name])),
) as Record<PermissionId, string>;

export const peopleLabel = (n: number) =>
  n === 0 ? "No one yet" : n === 1 ? "1 person" : `${n} people`;

/** "Tunde Bakare, Amaka Obi and 4 others" */
export function namesSummary(names: string[]) {
  if (names.length === 0) return "";
  if (names.length === 1) return names[0]!;
  if (names.length === 2) return `${names[0]} and ${names[1]}`;
  const rest = names.length - 2;
  return `${names[0]}, ${names[1]} and ${rest} ${rest === 1 ? "other" : "others"}`;
}

/* ── Page chrome: breadcrumb top bar + centred column ────── */

export function RolePage({
  crumb,
  children,
}: {
  crumb: string;
  children: ReactNode;
}) {
  return (
    <OwnerShell
      pageTitle={
        <span className="flex items-start gap-[6px]">
          <Link
            to={ROUTES.OWNER.SETTINGS.absPath}
            className="hover:text-[var(--color-text-primary)]"
          >
            Settings
          </Link>
          <span aria-hidden="true">/</span>
          <Link
            to={ROUTES.OWNER.SETTINGS_ROLES.absPath}
            className="hover:text-[var(--color-text-primary)]"
          >
            Roles &amp; permissions
          </Link>
          <span aria-hidden="true">/</span>
          <span
            aria-current="page"
            className="font-medium text-[var(--color-text-primary)]"
          >
            {crumb}
          </span>
        </span>
      }
    >
      <div className="mx-auto w-full max-w-[1188px] px-[24px] pb-[24px] pt-[48px] lg:px-[96px]">
        <div className="flex w-full flex-col gap-[20px] pt-[28px]">
          {children}
        </div>
      </div>
    </OwnerShell>
  );
}

export function RoleHeading({
  title,
  subtitle,
  badge,
  children,
}: {
  title: string;
  subtitle: string;
  badge?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <div className="flex w-full flex-wrap items-center gap-[12px]">
      <div className="flex min-w-0 flex-1 flex-col gap-[4px]">
        <div className="flex items-center gap-[10px]">
          <h1 className="truncate text-[26px] font-semibold leading-[32px] text-[var(--color-text-primary)]">
            {title}
          </h1>
          {badge}
        </div>
        <p className="text-[14px] leading-[20px] text-[var(--color-text-muted)]">
          {subtitle}
        </p>
      </div>
      {children}
    </div>
  );
}

export function CustomBadge() {
  return (
    <span className="shrink-0 rounded-full bg-[var(--color-badge-bg)] px-[8px] py-[2px] text-[11px] font-semibold leading-[14px] text-[var(--color-brand-primary)]">
      Custom
    </span>
  );
}

/** Rounded-full button used on role screens (px16 py10, 14 Medium). */
export function RoleButton({
  variant = "outline",
  className,
  type = "button",
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "outline" | "danger";
}) {
  return (
    <button
      type={type}
      {...props}
      className={cn(
        "inline-flex shrink-0 items-center justify-center gap-[8px] whitespace-nowrap rounded-full px-[16px] py-[10px] text-[14px] font-medium leading-[20px] transition-colors",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-border-focus)] focus-visible:ring-offset-2",
        "disabled:cursor-not-allowed disabled:bg-[var(--color-kbd-bg)] disabled:text-[var(--color-text-muted)]",
        variant === "primary" &&
          "bg-[var(--color-brand-primary)] text-white enabled:hover:bg-[var(--color-brand-primary-hover)]",
        variant === "outline" &&
          "border border-[var(--color-border-subtle)] bg-[var(--color-panel-bg)] text-[var(--color-text-primary)] enabled:hover:bg-[var(--color-page-bg)] disabled:border-transparent",
        variant === "danger" &&
          "bg-[#c4282d] text-white enabled:hover:bg-[#a11e23]",
        className,
      )}
    />
  );
}

/* ── Checkbox (role editor variant: muted border, 12px tick) ── */

export function RoleCheckbox({
  checked,
  indeterminate,
}: {
  checked: boolean;
  indeterminate?: boolean;
}) {
  if (checked || indeterminate) {
    return (
      <span className="flex size-[18px] shrink-0 items-center justify-center rounded-[5px] bg-[var(--color-brand-primary)]">
        {checked ? (
          <img src={tick12} alt="" aria-hidden="true" className="size-[12px]" />
        ) : (
          <span className="h-[1.5px] w-[8px] rounded-full bg-white" />
        )}
      </span>
    );
  }
  return (
    <span className="block size-[18px] shrink-0 rounded-[5px] border-[1.5px] border-[var(--color-text-muted)] bg-[var(--color-panel-bg)]" />
  );
}

/* ── Toggle tile (Full access / Only their branches) ─────── */

export function ToggleTile({
  icon,
  title,
  description,
  checked,
  onCheckedChange,
  disabled,
}: {
  icon: string;
  title: string;
  description: string;
  checked: boolean;
  onCheckedChange: (v: boolean) => void;
  disabled?: boolean;
}) {
  return (
    <div
      className={cn(
        "flex w-full items-center gap-[16px] rounded-[16px] border border-[var(--color-border-subtle)] bg-[var(--color-panel-bg)] px-[20px] py-[16px]",
        disabled && "opacity-60",
      )}
    >
      <span className="flex size-[40px] shrink-0 items-center justify-center rounded-[10px] border border-[var(--color-border-subtle)]">
        <img src={icon} alt="" aria-hidden="true" className="size-[18px]" />
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-[2px]">
        <p className="text-[15px] font-semibold leading-[20px] text-[var(--color-text-primary)]">
          {title}
        </p>
        <p className="text-[13px] leading-[18px] text-[var(--color-text-muted)]">
          {description}
        </p>
      </div>
      <Switch
        checked={checked}
        onCheckedChange={onCheckedChange}
        disabled={disabled}
        aria-label={title}
        className="disabled:opacity-100"
      />
    </div>
  );
}

/* ── Permission group tables ─────────────────────────────── */

export function PermissionTables({
  value,
  onChange,
  readOnly,
}: {
  value: PermissionId[];
  onChange?: (next: PermissionId[]) => void;
  readOnly?: boolean;
}) {
  const on = new Set(value);
  const set = (ids: PermissionId[], enabled: boolean) => {
    const next = new Set(on);
    ids.forEach((id) => (enabled ? next.add(id) : next.delete(id)));
    onChange?.(
      PERMISSION_GROUPS.flatMap((g) => g.permissions.map((p) => p.id)).filter(
        (id) => next.has(id),
      ),
    );
  };

  return (
    <>
      {PERMISSION_GROUPS.map((g) => {
        const ids = g.permissions.map((p) => p.id);
        const count = ids.filter((id) => on.has(id)).length;
        const all = count === ids.length;
        const some = count > 0 && !all;
        return (
          <div
            key={g.id}
            role="group"
            aria-label={g.name}
            className={cn(
              "flex w-full flex-col overflow-hidden rounded-[16px] border border-[var(--color-border-subtle)] bg-[var(--color-panel-bg)]",
              readOnly && "opacity-60",
            )}
          >
            <label
              className={cn(
                "flex w-full items-center gap-[16px] bg-[var(--color-page-bg)] px-[20px] py-[12px]",
                !readOnly && "cursor-pointer",
              )}
            >
              <span className="w-[300px] shrink-0 text-[13px] font-semibold leading-[18px] text-[var(--color-text-primary)] max-md:w-auto max-md:flex-1">
                {g.name}
              </span>
              <span className="flex-1 text-[13px] font-medium leading-[18px] text-[var(--color-text-muted)] max-md:hidden">
                Description
              </span>
              <input
                type="checkbox"
                className="sr-only"
                checked={all}
                disabled={readOnly}
                aria-label={`All ${g.name.toLowerCase()} permissions`}
                ref={(el) => {
                  if (el) el.indeterminate = some;
                }}
                onChange={() => set(ids, !all)}
              />
              {/* The header box only reflects "all on"; a partial group stays empty, as in Figma. */}
              <RoleCheckbox checked={all} />
            </label>
            {g.permissions.map((p) => (
              <label
                key={p.id}
                className={cn(
                  "flex w-full items-center gap-[16px] border-t border-[var(--color-border-subtle)] px-[20px] py-[13px] has-[:focus-visible]:bg-[var(--color-page-bg)]",
                  !readOnly && "cursor-pointer hover:bg-[var(--color-page-bg)]",
                )}
              >
                <span className="flex w-[300px] shrink-0 items-center gap-[10px] max-md:w-auto max-md:flex-1">
                  <img
                    src={PERMISSION_ICON[p.id]}
                    alt=""
                    aria-hidden="true"
                    className="size-[16px] shrink-0"
                  />
                  <span className="flex min-w-0 flex-col">
                    <span className="text-[14px] font-medium leading-[20px] text-[var(--color-text-primary)]">
                      {p.name}
                    </span>
                    <span className="text-[13px] leading-[18px] text-[var(--color-text-muted)] md:hidden">
                      {p.description}
                    </span>
                  </span>
                </span>
                <span className="flex-1 text-[14px] leading-[20px] text-[var(--color-text-muted)] max-md:hidden">
                  {p.description}
                </span>
                <input
                  type="checkbox"
                  className="sr-only"
                  checked={on.has(p.id)}
                  disabled={readOnly}
                  aria-label={p.name}
                  onChange={(e) => set([p.id], e.target.checked)}
                />
                <RoleCheckbox checked={on.has(p.id)} />
              </label>
            ))}
          </div>
        );
      })}
    </>
  );
}

/* ── Banner (neutral, with icon) ─────────────────────────── */

export function RoleBanner({
  icon,
  children,
}: {
  icon: string;
  children: ReactNode;
}) {
  return (
    <div
      role="note"
      className="flex w-full items-center gap-[12px] rounded-[12px] border border-[#e2e4e9] bg-[#f3f4f6] px-[16px] py-[12px]"
    >
      <img
        src={icon}
        alt=""
        aria-hidden="true"
        className="size-[18px] shrink-0"
      />
      <p className="flex-1 text-[14px] font-medium leading-[20px] text-[var(--color-text-primary)]">
        {children}
      </p>
    </div>
  );
}

/* ── Modal shell (rounded 20, p24, gap16, 480 wide) ──────── */

export function RoleModal({
  open,
  label,
  onClose,
  width = 480,
  gap = 16,
  children,
}: {
  open: boolean;
  label: string;
  onClose: () => void;
  width?: number;
  gap?: number;
  children: ReactNode;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  if (!open) return null;
  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center p-[16px]">
      <button
        type="button"
        aria-label="Close dialog"
        tabIndex={-1}
        onClick={onClose}
        className="absolute inset-0 cursor-default bg-[var(--color-overlay)]"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={label}
        style={{ maxWidth: width, gap }}
        className="relative flex max-h-full w-full flex-col overflow-y-auto rounded-[20px] bg-[var(--color-panel-bg)] p-[24px] shadow-[0px_16px_48px_0px_#00000033]"
      >
        {children}
      </div>
    </div>,
    document.body,
  );
}

export function ConfirmModal({
  open,
  icon,
  title,
  body,
  extra,
  cancelLabel = "Cancel",
  confirmLabel,
  danger,
  confirmDisabled,
  onCancel,
  onConfirm,
}: {
  open: boolean;
  icon: string;
  title: string;
  body: ReactNode;
  extra?: ReactNode;
  cancelLabel?: string;
  confirmLabel: string;
  danger?: boolean;
  confirmDisabled?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  return (
    <RoleModal open={open} label={title} onClose={onCancel}>
      <span className="flex size-[44px] items-center justify-center rounded-[12px] bg-[#fef6e7]">
        <img src={icon} alt="" aria-hidden="true" className="size-[22px]" />
      </span>
      <h2 className="text-[20px] font-semibold leading-[28px] text-[var(--color-text-primary)]">
        {title}
      </h2>
      <div className="text-[14px] leading-[21px] text-[var(--color-text-muted)]">
        {body}
      </div>
      {extra}
      <div className="flex w-full justify-end gap-[10px] pt-[8px]">
        <RoleButton onClick={onCancel}>{cancelLabel}</RoleButton>
        <RoleButton
          variant={danger ? "danger" : "primary"}
          disabled={confirmDisabled}
          onClick={onConfirm}
          autoFocus
        >
          {confirmLabel}
        </RoleButton>
      </div>
    </RoleModal>
  );
}

/** "− Cancel orders" / "+ Issue refunds" rows inside the update-access modal. */
export function ChangeList({
  added,
  removed,
}: {
  added: PermissionId[];
  removed: PermissionId[];
}) {
  return (
    <div className="flex w-full flex-col gap-[8px]">
      {removed.length > 0 ? (
        <div className="flex w-full flex-col rounded-[10px] bg-[#fdeeee] px-[14px] py-[10px]">
          {removed.map((id) => (
            <p
              key={id}
              className="whitespace-pre text-[14px] font-medium leading-[20px] text-[#a11e23]"
            >
              {`−  ${PERMISSION_NAME[id]}`}
            </p>
          ))}
        </div>
      ) : null}
      {added.length > 0 ? (
        <div className="flex w-full flex-col rounded-[10px] bg-[#e7f6ec] px-[14px] py-[10px]">
          {added.map((id) => (
            <p
              key={id}
              className="whitespace-pre text-[14px] font-medium leading-[20px] text-[#1b6b3a]"
            >
              {`+  ${PERMISSION_NAME[id]}`}
            </p>
          ))}
        </div>
      ) : null}
    </div>
  );
}

/* ── Assign people (Update staff, 4119:47006) ────────────── */

function SmallAvatar({ member }: { member: StaffMember }) {
  const c = AVATAR[member.tone];
  return (
    <span
      aria-hidden="true"
      className="flex size-[28px] shrink-0 items-center justify-center rounded-[14px] text-[11px] font-semibold leading-[14px]"
      style={{ backgroundColor: c.bg, color: c.fg }}
    >
      {initials(member.name)}
    </span>
  );
}

const firstName = (n: string) => n.split(" ")[0] ?? n;

export function AssignPeopleDialog({
  open,
  role,
  roles,
  staff,
  skipLabel = "Cancel",
  onClose,
  onAssign,
}: {
  open: boolean;
  role: Role;
  roles: Role[];
  staff: StaffMember[];
  skipLabel?: string;
  onClose: () => void;
  onAssign: (ids: string[]) => void;
}) {
  const [query, setQuery] = useState("");
  const [picked, setPicked] = useState<string[]>([]);

  useEffect(() => {
    if (open) {
      setQuery("");
      setPicked([]);
    }
  }, [open]);

  const nameOf = (id: string) => roles.find((r) => r.id === id)?.name ?? "—";
  const members = staff.filter((s) => s.roleId === role.id);
  const candidates = staff.filter((s) => s.roleId !== role.id);
  const q = query.trim().toLowerCase();
  const visible = [...candidates, ...members].filter(
    (s) =>
      !q ||
      s.name.toLowerCase().includes(q) ||
      nameOf(s.roleId).toLowerCase().includes(q),
  );

  const note = useMemo(() => {
    if (picked.length === 0) return null;
    const moving = staff.filter((s) => picked.includes(s.id));
    const bySource = new Map<string, number>();
    moving.forEach((s) =>
      bySource.set(s.roleId, (bySource.get(s.roleId) ?? 0) + 1),
    );
    const changes = [...bySource.entries()].map(([rid, n]) => {
      const total = staff.filter((s) => s.roleId === rid).length;
      return `${nameOf(rid)} will go from ${total} ${total === 1 ? "person" : "people"} to ${total - n}`;
    });
    const who = moving.map((s) => firstName(s.name));
    const whoText =
      who.length <= 2 ? who.join(" and ") : `${who.length} people`;
    return `${changes.join(". ")}. ${whoText} ${who.length === 1 ? "gets" : "get"} the new permissions next time their app refreshes.`;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [picked, staff, roles]);

  const toggle = (id: string) =>
    setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));

  return (
    <RoleModal
      open={open}
      label={`Assign people to ${role.name}`}
      onClose={onClose}
      width={520}
      gap={14}
    >
      <h2 className="text-[20px] font-semibold leading-[28px] text-[var(--color-text-primary)]">
        Assign people to {role.name}
      </h2>
      <p className="text-[14px] leading-[21px] text-[var(--color-text-muted)]">
        Each person has one role. Picking someone moves them out of their
        current role.
      </p>
      <label className="flex w-full items-center gap-[8px] rounded-[8px] border border-[var(--color-border-subtle)] px-[12px] py-[9px] focus-within:border-[var(--color-brand-primary)]">
        <img src={search14} alt="" aria-hidden="true" className="size-[14px]" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search staff"
          aria-label="Search staff"
          className="min-w-0 flex-1 bg-transparent text-[14px] leading-[20px] text-[var(--color-text-primary)] outline-none placeholder:text-[var(--color-text-muted)]"
        />
      </label>
      <div className="flex max-h-[290px] w-full flex-col overflow-y-auto rounded-[12px] border border-[var(--color-border-subtle)] [&>*+*]:border-t [&>*+*]:border-[var(--color-border-subtle)]">
        {visible.map((s) => {
          const locked = s.roleId === "owner" || s.roleId === role.id;
          const isPicked = picked.includes(s.id);
          const sub =
            s.roleId === "owner"
              ? "Owner · can’t be moved"
              : s.roleId === role.id
                ? `Already ${role.name}`
                : isPicked
                  ? `${nameOf(s.roleId)} → ${role.name}`
                  : nameOf(s.roleId);
          return (
            <label
              key={s.id}
              className={cn(
                "flex w-full items-center gap-[12px] px-[14px] py-[10px]",
                locked
                  ? "opacity-50"
                  : "cursor-pointer hover:bg-[var(--color-page-bg)] has-[:focus-visible]:bg-[var(--color-page-bg)]",
              )}
            >
              <input
                type="checkbox"
                className="sr-only"
                checked={s.roleId === role.id || isPicked}
                disabled={locked}
                onChange={() => toggle(s.id)}
                aria-label={s.name}
              />
              <RoleCheckbox checked={s.roleId === role.id || isPicked} />
              <SmallAvatar member={s} />
              <span className="flex min-w-0 flex-1 flex-col gap-px">
                <span className="truncate text-[14px] font-medium leading-[20px] text-[var(--color-text-primary)]">
                  {s.name}
                </span>
                <span
                  className={cn(
                    "truncate text-[12px] leading-[16px]",
                    isPicked
                      ? "text-[var(--color-brand-primary)]"
                      : "text-[var(--color-text-muted)]",
                  )}
                >
                  {sub}
                </span>
              </span>
            </label>
          );
        })}
        {visible.length === 0 ? (
          <p className="px-[14px] py-[16px] text-[14px] leading-[20px] text-[var(--color-text-muted)]">
            No staff match “{query}”.
          </p>
        ) : null}
      </div>
      {note ? (
        <p
          aria-live="polite"
          className="w-full rounded-[10px] bg-[#fef6e7] px-[12px] py-[10px] text-[13px] leading-[18px] text-[#8a3c07]"
        >
          {note}
        </p>
      ) : null}
      <div className="flex w-full justify-end gap-[10px]">
        <RoleButton onClick={onClose}>{skipLabel}</RoleButton>
        <RoleButton
          variant="primary"
          disabled={picked.length === 0}
          onClick={() => onAssign(picked)}
        >
          {picked.length === 0
            ? "Assign people"
            : `Assign ${peopleLabel(picked.length)}`}
        </RoleButton>
      </div>
    </RoleModal>
  );
}
