import { useEffect, useRef, useState } from "react";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import { Repeat, Show } from "meemaw";
import { ROUTES } from "@shared/constants/routes";
import { cn } from "@shared/utils/cn";
import {
  railHomeUrl,
  railOrdersUrl,
  railMenusUrl,
  railQrUrl,
  railFinanceUrl,
  railReportsUrl,
  railSettingsUrl,
  railHelpUrl,
  mChevronDownUrl,
  mSearchUrl,
  mBellUrl,
  tabHomeUrl,
  tabOrdersUrl,
  tabMenusUrl,
  tabTablesUrl,
  tabMoreUrl,
  rowChevronUrl,
} from "@ui/assets/reports";

/** Renders a Figma SVG asset as a mask so it can take the current text colour (theme + active states). */
export function MaskIcon({
  src,
  size,
  className,
}: Readonly<{ src: string; size: number; className?: string }>) {
  return (
    <span
      aria-hidden="true"
      className={cn("block shrink-0 bg-current", className)}
      style={{
        width: size,
        height: size,
        maskImage: `url("${src}")`,
        WebkitMaskImage: `url("${src}")`,
        maskSize: "100% 100%",
        WebkitMaskSize: "100% 100%",
        maskRepeat: "no-repeat",
        WebkitMaskRepeat: "no-repeat",
      }}
    />
  );
}

/* ── Reports sub-routes (Figma 4001:27934) ── */

export const REPORT_LINKS = [
  { label: "Report summary", chip: "Summary", path: ROUTES.OWNER.REPORTS.absPath },
  { label: "Sales report", chip: "Sales report", path: ROUTES.OWNER.REPORTS_SALES.absPath },
  { label: "Sales by order", chip: "By order", path: ROUTES.OWNER.REPORTS_ORDERS.absPath },
  {
    label: "Sales by payment method",
    chip: "By payment method",
    path: ROUTES.OWNER.REPORTS_PAYMENTS.absPath,
  },
  { label: "Waiter calls", chip: "Waiter calls", path: ROUTES.OWNER.REPORTS_WAITER_CALLS.absPath },
];

export function useIsReportsRoute() {
  const { pathname } = useLocation();
  return pathname.startsWith(ROUTES.OWNER.REPORTS.absPath);
}

/** Desktop side-nav children under "Reports". */
export function ReportsSubnav() {
  return (
    <div id="reports-subnav" className="flex flex-col pl-[21px] pb-[4px] animate-[menu-rise-in_160ms_ease-out] motion-reduce:animate-none">
      <div className="flex flex-col gap-[2px] border-l border-[var(--color-border-subtle)] pl-[10px]">
        <Repeat each={REPORT_LINKS}>
          {(link) => (
            <NavLink
              key={link.path}
              to={link.path}
              end
              className={({ isActive }) =>
                cn(
                  "rounded-[6px] py-[7px] pl-[10px] pr-[8px] text-[14px] leading-[20px] tracking-[-0.056px] whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-border-focus)]",
                  isActive
                    ? "bg-[var(--color-nav-item-active)] font-semibold text-[var(--color-text-primary)]"
                    : "font-medium text-[var(--color-text-muted)] hover:bg-[var(--color-action-ghost-hover)] hover:text-[var(--color-text-primary)]",
                )
              }
            >
              {link.label}
            </NavLink>
          )}
        </Repeat>
      </div>
    </div>
  );
}

/** Mobile + tablet report switcher chips (Figma 2082:10447 / 2082:11576). */
export function ReportChips() {
  return (
    <nav
      aria-label="Reports"
      className="-mx-[16px] flex gap-[8px] overflow-x-auto px-[16px] [scrollbar-width:none] md:-mx-[32px] md:px-[32px] lg:hidden [&::-webkit-scrollbar]:hidden"
    >
      <Repeat each={REPORT_LINKS}>
        {(link) => (
          <NavLink
            key={link.path}
            to={link.path}
            end
            className={({ isActive }) =>
              cn(
                "shrink-0 whitespace-nowrap rounded-full px-[14px] py-[8px] text-[13px] font-medium leading-[18px] transition-colors",
                isActive
                  ? "bg-[var(--color-brand-primary)] text-white"
                  : "border border-[var(--color-border-subtle)] bg-[var(--color-panel-bg)] py-[7px] text-[var(--color-text-primary)] hover:bg-[var(--color-action-ghost-hover)]",
              )
            }
          >
            {link.chip}
          </NavLink>
        )}
      </Repeat>
    </nav>
  );
}

/* ── Tablet: collapsed icon rail (Figma 2082:11877 "Side nav/Collapsed/On") ── */

const RAIL_ITEMS = [
  { label: "Home", icon: railHomeUrl, path: ROUTES.OWNER.DASHBOARD.absPath },
  { label: "Orders", icon: railOrdersUrl, path: ROUTES.OWNER.ORDERS.absPath, dot: true },
  { label: "Menus", icon: railMenusUrl, path: ROUTES.OWNER.MENU.absPath, end: true },
  { label: "Tables & QR", icon: railQrUrl, path: ROUTES.OWNER.TABLES.absPath },
  { label: "Finance", icon: railFinanceUrl, path: ROUTES.OWNER.PAYOUTS.absPath },
  { label: "Reports", icon: railReportsUrl, path: ROUTES.OWNER.REPORTS.absPath, dot: true },
  { label: "Settings", icon: railSettingsUrl, path: ROUTES.OWNER.SETTINGS.absPath },
];

function RailDot() {
  // Figma "Badge dot": 10px brand dot with a 2px nav-bg ring (asset rail-badge-dot.svg), drawn in CSS so the ring follows the theme.
  return (
    <span
      aria-hidden="true"
      className="pointer-events-none absolute left-[24px] top-[3px] size-[14px] rounded-full border-2 border-[var(--color-page-bg)] bg-[var(--color-brand-primary)]"
    />
  );
}

export function TabletRail({ onHelp }: Readonly<{ onHelp: () => void }>) {
  return (
    <aside className="hidden h-full w-[72px] shrink-0 flex-col items-center bg-[var(--color-page-bg)] px-[16px] pb-[16px] pt-[12px] md:flex lg:hidden">
      <div className="flex size-[40px] items-center justify-center">
        <span className="flex size-[28px] items-center justify-center rounded-[8px] bg-[var(--color-brand-primary)] text-[14px] font-semibold leading-[20px] tracking-[-0.056px] text-white">
          P
        </span>
      </div>
      <div className="h-[12px] shrink-0" />
      <nav aria-label="Main" className="flex flex-col gap-[2px]">
        <Repeat each={RAIL_ITEMS}>
          {(item) => (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.end}
              aria-label={item.label}
              title={item.label}
              className={({ isActive }) =>
                cn(
                  "relative flex size-[40px] items-center justify-center rounded-[10px] p-[10px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-border-focus)]",
                  isActive
                    ? "bg-[var(--color-nav-item-active)]"
                    : "hover:bg-[var(--color-action-ghost-hover)]",
                )
              }
            >
              <MaskIcon src={item.icon} size={16} className="text-[var(--color-brand-primary)]" />
              <Show when={!!item.dot}>
                <RailDot />
              </Show>
            </NavLink>
          )}
        </Repeat>
      </nav>
      <div className="flex-1" />
      <button
        type="button"
        aria-label="Help centre"
        title="Help centre"
        onClick={onHelp}
        className="relative flex size-[40px] items-center justify-center rounded-[10px] p-[10px] transition-colors hover:bg-[var(--color-action-ghost-hover)]"
      >
        <img src={railHelpUrl} alt="" aria-hidden="true" width={16} height={16} className="block size-[16px]" />
        <RailDot />
      </button>
    </aside>
  );
}

/* ── Mobile: top bar (Figma 2042:7076) ── */

export function MobileTopBar({ onSearch }: Readonly<{ onSearch: () => void }>) {
  return (
    <header className="flex h-[56px] shrink-0 items-center gap-[8px] border-b border-[var(--color-border-subtle)] bg-[var(--color-panel-bg)] py-[10px] pl-[16px] pr-[12px] md:hidden">
      <button type="button" className="flex min-w-0 flex-1 items-center gap-[8px] text-left">
        <span className="flex size-[28px] shrink-0 items-center justify-center rounded-[8px] bg-[var(--color-brand-primary)] text-[14px] font-semibold leading-[20px] text-white">
          P
        </span>
        <span className="truncate text-[15px] font-semibold leading-[20px] tracking-[-0.3px] text-[var(--color-text-primary)]">
          The Peppersoup Villa
        </span>
        <img src={mChevronDownUrl} alt="" aria-hidden="true" width={16} height={16} className="block size-[16px] shrink-0" />
      </button>
      <button
        type="button"
        aria-label="Search"
        onClick={onSearch}
        className="flex size-[36px] shrink-0 items-center justify-center rounded-[8px] hover:bg-[var(--color-page-bg)]"
      >
        <img src={mSearchUrl} alt="" aria-hidden="true" width={20} height={20} className="block size-[20px]" />
      </button>
      <button
        type="button"
        aria-label="Notifications"
        className="flex size-[36px] shrink-0 items-center justify-center rounded-[8px] hover:bg-[var(--color-page-bg)]"
      >
        <img src={mBellUrl} alt="" aria-hidden="true" width={20} height={20} className="block size-[20px]" />
      </button>
      <span className="flex size-[28px] shrink-0 items-center justify-center rounded-full bg-[#fbe1ec] text-[12px] font-medium leading-[16px] text-[#a3245a]">
        A
      </span>
    </header>
  );
}

/* ── Mobile: bottom tab bar (Figma 2042:7075) ── */

const MORE_LINKS = [
  { label: "Finance", path: ROUTES.OWNER.PAYOUTS.absPath },
  { label: "Reports", path: ROUTES.OWNER.REPORTS.absPath },
  { label: "Settings", path: ROUTES.OWNER.SETTINGS.absPath },
];

function tabMatches(pathname: string, path: string, end?: boolean) {
  return end ? pathname === path : pathname === path || pathname.startsWith(`${path}/`);
}

export function MobileTabBar({
  onHelp,
  incomingOrdersCount = 0,
}: Readonly<{ onHelp: () => void; incomingOrdersCount?: number }>) {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const [moreOpen, setMoreOpen] = useState(false);
  const sheetRef = useRef<HTMLDivElement>(null);

  useEffect(() => setMoreOpen(false), [pathname]);
  useEffect(() => {
    if (!moreOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setMoreOpen(false);
    window.addEventListener("keydown", onKey);
    sheetRef.current?.querySelector<HTMLElement>("button")?.focus();
    return () => window.removeEventListener("keydown", onKey);
  }, [moreOpen]);

  const tabs = [
    { label: "Home", icon: tabHomeUrl, path: ROUTES.OWNER.DASHBOARD.absPath },
    {
      label: "Orders",
      icon: tabOrdersUrl,
      path: ROUTES.OWNER.ORDERS.absPath,
      badge: incomingOrdersCount > 0 ? incomingOrdersCount : undefined,
    },
    { label: "Menus", icon: tabMenusUrl, path: ROUTES.OWNER.MENU.absPath, end: true },
    { label: "Tables", icon: tabTablesUrl, path: ROUTES.OWNER.TABLES.absPath },
  ];
  const mainActive = tabs.some((t) => tabMatches(pathname, t.path, t.end));
  const moreActive = !mainActive;

  return (
    <>
      <nav
        aria-label="Main"
        className="flex shrink-0 items-start border-t border-[var(--color-border-subtle)] bg-[var(--color-panel-bg)] px-[8px] pt-[8px] pb-[max(8px,env(safe-area-inset-bottom))] md:hidden"
      >
        {tabs.map((t) => {
          const active = tabMatches(pathname, t.path, t.end);
          return (
            <NavLink
              key={t.path}
              to={t.path}
              end={t.end}
              className="flex flex-1 flex-col items-center gap-[4px] py-[4px]"
            >
              <span className="relative size-[24px]">
                <MaskIcon
                  src={t.icon}
                  size={24}
                  className={active ? "text-[var(--color-brand-primary)]" : "text-[var(--color-text-muted)]"}
                />
                <Show when={!!t.badge}>
                  <span className="absolute -top-[4px] left-[14px] rounded-full border-2 border-[var(--color-panel-bg)] bg-[var(--color-brand-primary)] px-[5px] text-[10px] font-semibold leading-[14px] text-white">
                    {t.badge}
                  </span>
                </Show>
              </span>
              <span
                className={cn(
                  "text-[11px] leading-[14px]",
                  active
                    ? "font-semibold text-[var(--color-brand-primary)]"
                    : "font-medium text-[var(--color-text-muted)]",
                )}
              >
                {t.label}
              </span>
            </NavLink>
          );
        })}
        <button
          type="button"
          aria-haspopup="dialog"
          aria-expanded={moreOpen}
          onClick={() => setMoreOpen(true)}
          className="flex flex-1 flex-col items-center gap-[4px] py-[4px]"
        >
          <MaskIcon
            src={tabMoreUrl}
            size={24}
            className={moreActive ? "text-[var(--color-brand-primary)]" : "text-[var(--color-text-muted)]"}
          />
          <span
            className={cn(
              "text-[11px] leading-[14px]",
              moreActive
                ? "font-semibold text-[var(--color-brand-primary)]"
                : "font-medium text-[var(--color-text-muted)]",
            )}
          >
            More
          </span>
        </button>
      </nav>

      <Show when={moreOpen}>
        <div className="fixed inset-0 z-[150] md:hidden" role="dialog" aria-modal="true" aria-label="More">
          <button
            type="button"
            aria-label="Close"
            className="absolute inset-0 bg-[var(--color-overlay)] animate-[menu-fade-in_150ms_ease-out]"
            onClick={() => setMoreOpen(false)}
          />
          <div
            ref={sheetRef}
            className="absolute inset-x-0 bottom-0 rounded-t-[20px] bg-[var(--color-panel-bg)] px-[8px] pt-[8px] pb-[max(16px,env(safe-area-inset-bottom))] animate-[menu-sheet-in_240ms_var(--easing-out)]"
          >
            <div className="mx-auto mb-[8px] h-[4px] w-[36px] rounded-full bg-[var(--color-border-subtle)]" />
            {[...MORE_LINKS, { label: "Help centre", path: "" }].map((l) => {
              const active = !!l.path && tabMatches(pathname, l.path);
              return (
                <button
                  key={l.label}
                  type="button"
                  onClick={() => {
                    setMoreOpen(false);
                    if (l.path) navigate(l.path);
                    else onHelp();
                  }}
                  className={cn(
                    "flex w-full items-center gap-[12px] rounded-[10px] py-[12px] pl-[16px] pr-[12px] text-left text-[15px] leading-[20px]",
                    active
                      ? "bg-[var(--color-nav-item-active)] font-semibold text-[var(--color-text-primary)]"
                      : "font-medium text-[var(--color-text-primary)]",
                  )}
                >
                  <span className="flex-1">{l.label}</span>
                  <img src={rowChevronUrl} alt="" aria-hidden="true" width={18} height={18} className="block size-[18px]" />
                </button>
              );
            })}
          </div>
        </div>
      </Show>
    </>
  );
}
