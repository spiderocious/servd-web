import { useEffect } from "react";
import type { ReactNode } from "react";
import { createPortal } from "react-dom";
import { Link } from "react-router-dom";
import { ROUTES } from "@shared/constants/routes";
import { cn } from "@shared/utils/cn";
import { Switch } from "@ui/primitives/switch";
import tick12 from "@ui/assets/settings/check-tick-12.svg";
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
import { PERMISSION_GROUPS } from "./team-data";
import type { PermissionId } from "./team-data";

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

