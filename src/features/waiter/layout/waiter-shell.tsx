import type { ReactNode } from "react";
import { NavLink, useLocation } from "react-router-dom";
import { Repeat, Show } from "meemaw";
import { ROUTES } from "@shared/constants/routes";
import { cn } from "@shared/utils/cn";
import { useAuth } from "@shared/context/auth-context";
import { MaskIcon } from "@features/owner/layout/owner-nav";
import {
  railCallsUrl,
  railOrdersUrl,
  railTablesUrl,
  railMeUrl,
  tabCallsUrl,
  tabOrdersUrl,
  tabTablesUrl,
  tabMeUrl,
} from "@ui/assets/waiter";
import { useShift, type ShiftStatus } from "../model/shift-store";

/* Waiter shell (Figma 6006:2739 web rail + header, 6006:2581 mobile header + tab bar). */

interface WaiterNavItem {
  label: string;
  path: string;
  railIcon: string;
  tabIcon: string;
  badge?: number;
}

const NAV: WaiterNavItem[] = [
  { label: "Calls", path: ROUTES.WAITER.CALLS.absPath, railIcon: railCallsUrl, tabIcon: tabCallsUrl, badge: 3 },
  { label: "Orders", path: ROUTES.WAITER.ORDERS.absPath, railIcon: railOrdersUrl, tabIcon: tabOrdersUrl },
  { label: "Tables", path: ROUTES.WAITER.TABLES.absPath, railIcon: railTablesUrl, tabIcon: tabTablesUrl },
  { label: "Me", path: ROUTES.WAITER.ME.absPath, railIcon: railMeUrl, tabIcon: tabMeUrl },
];

function useIsActive() {
  const { pathname } = useLocation();
  return (path: string) => pathname === path || pathname.startsWith(`${path}/`);
}

function CallsBadge({ count, className }: Readonly<{ count: number; className: string }>) {
  return (
    <span
      className={cn(
        "absolute rounded-full bg-[var(--color-w-badge)] px-[5px] py-px text-[10px] font-semibold leading-[14px] text-white",
        className,
      )}
    >
      {count}
    </span>
  );
}

function SideRail() {
  const isActive = useIsActive();
  return (
    <nav
      aria-label="Waiter"
      className="sticky top-0 hidden h-dvh w-[88px] shrink-0 flex-col items-center gap-[8px] border-r border-[var(--color-border-subtle)] bg-[var(--color-panel-bg)] py-[16px] md:flex"
    >
      <span className="flex size-[28px] items-center justify-center rounded-[8px] bg-[var(--color-brand-primary)] text-[14px] font-semibold leading-[20px] text-white">
        P
      </span>
      <span className="h-[16px]" aria-hidden="true" />
      <Repeat each={NAV}>
        {(item) => {
          const active = isActive(item.path);
          return (
            <NavLink
              key={item.path}
              to={item.path}
              aria-current={active ? "page" : undefined}
              className={cn(
                "relative flex w-[64px] flex-col items-center gap-[4px] rounded-[12px] py-[10px] text-[11px] leading-[14px] transition-colors",
                active
                  ? "bg-[var(--color-nav-item-active)] font-semibold text-[var(--color-text-primary)]"
                  : "font-medium text-[var(--color-text-muted)] hover:bg-[var(--color-page-bg)]",
              )}
            >
              <MaskIcon src={item.railIcon} size={22} />
              {item.label}
              <Show when={!!item.badge}>
                <CallsBadge count={item.badge ?? 0} className="left-[38px] top-[4px]" />
              </Show>
            </NavLink>
          );
        }}
      </Repeat>
    </nav>
  );
}

function MobileTabBar() {
  const isActive = useIsActive();
  return (
    <nav
      aria-label="Waiter"
      className="fixed inset-x-0 bottom-0 z-[60] flex border-t border-[var(--color-border-subtle)] bg-[var(--color-panel-bg)] pb-[env(safe-area-inset-bottom)] pt-[8px] md:hidden"
    >
      <Repeat each={NAV}>
        {(item) => {
          const active = isActive(item.path);
          return (
            <NavLink
              key={item.path}
              to={item.path}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex h-[52px] flex-1 flex-col items-center gap-[4px] text-[11px] leading-[14px]",
                active
                  ? "font-semibold text-[var(--color-brand-primary)]"
                  : "font-medium text-[var(--color-text-muted)]",
              )}
            >
              <span className="relative">
                <MaskIcon src={item.tabIcon} size={24} />
                <Show when={!!item.badge}>
                  <CallsBadge count={item.badge ?? 0} className="left-[14px] top-[-4px]" />
                </Show>
              </span>
              {item.label}
            </NavLink>
          );
        }}
      </Repeat>
    </nav>
  );
}

const PILL: Record<ShiftStatus, { label: string; cls: string; dot: string }> = {
  scheduled: {
    label: "Scheduled",
    cls: "bg-[var(--color-kbd-bg)] text-[var(--color-text-primary)]",
    dot: "bg-[var(--color-w-free-dot)]",
  },
  on: {
    label: "On shift",
    cls: "bg-[var(--color-positive-bg)] text-[var(--color-done-fg)]",
    dot: "bg-[var(--color-w-go)]",
  },
  break: {
    label: "On break",
    cls: "bg-[var(--color-warning-bg)] text-[var(--color-passed-fg)]",
    dot: "bg-[var(--color-warning-fg)]",
  },
  off: {
    label: "Off shift",
    cls: "bg-[var(--color-kbd-bg)] text-[var(--color-text-primary)]",
    dot: "bg-[var(--color-w-free-dot)]",
  },
};

export function ShiftPill() {
  const { status } = useShift();
  const p = PILL[status];
  return (
    <span
      className={cn(
        "flex shrink-0 items-center gap-[6px] rounded-full px-[10px] py-[6px] text-[12px] font-semibold leading-[16px]",
        p.cls,
      )}
    >
      <span className={cn("size-[8px] rounded-full", p.dot)} aria-hidden="true" />
      {p.label}
    </span>
  );
}

export function initialsOf(name: string | undefined) {
  if (!name) return undefined;
  const parts = name.trim().split(/\s+/);
  return ((parts[0]?.[0] ?? "") + (parts[1]?.[0] ?? "")).toUpperCase() || undefined;
}

export function WaiterAvatar({
  size = 40,
  initials = "TB",
  tone = "green",
}: Readonly<{ size?: 32 | 40 | 64; initials?: string; tone?: "green" | "pink" }>) {
  const text = { 32: "text-[12px] leading-[17px]", 40: "text-[14px] leading-[18px]", 64: "text-[23px] leading-[32px]" }[size];
  return (
    <span
      className={cn(
        "flex shrink-0 items-center justify-center rounded-full font-semibold",
        tone === "green"
          ? "bg-[var(--color-paid-bg)] text-[var(--color-paid-fg)]"
          : "bg-[var(--color-w-pink-bg)] text-[var(--color-w-pink-fg)]",
        text,
      )}
      style={{ width: size, height: size }}
    >
      {initials}
    </span>
  );
}

function shiftEndLabel(endsAt: string | null) {
  if (!endsAt) return null;
  return `until ${new Date(endsAt).toLocaleTimeString("en-GB", { hour: "numeric", minute: "2-digit", hour12: true })}`;
}

function WaiterHeader() {
  const { user } = useAuth();
  const { current } = useShift();
  const endLabel = shiftEndLabel(current?.endsAt ?? null);
  return (
    <header className="sticky top-0 z-[50] flex h-[64px] shrink-0 items-center gap-[12px] border-b border-[var(--color-border-subtle)] bg-[var(--color-panel-bg)] px-[16px] py-[12px]">
      <WaiterAvatar initials={initialsOf(user?.name)} />
      <div className="flex min-w-0 flex-1 flex-col">
        <p className="truncate text-[15px] font-semibold leading-[20px] text-[var(--color-text-primary)]">
          {user?.name ?? "Waiter"}
        </p>
        {/* Area assignment has no backend data path (Gap 9, flagged-kitchen.md) — only the
            real shift end time is shown here instead of a fabricated area string. */}
        <Show when={!!endLabel}>
          <p className="truncate text-[12px] leading-[16px] text-[var(--color-text-muted)]">{endLabel}</p>
        </Show>
      </div>
      <ShiftPill />
    </header>
  );
}

export function WaiterShell({
  children,
  bottomBar,
}: Readonly<{ children: ReactNode; bottomBar?: ReactNode }>) {
  return (
    <div className="flex min-h-dvh bg-[var(--color-page-bg)] text-[var(--color-text-primary)]">
      <SideRail />
      <div className="flex min-w-0 flex-1 flex-col">
        <WaiterHeader />
        <main className="flex min-h-0 flex-1 flex-col px-[16px] pb-[calc(84px+env(safe-area-inset-bottom))] pt-[20px] md:p-[24px]">
          {children}
        </main>
      </div>
      {bottomBar}
      <MobileTabBar />
    </div>
  );
}
