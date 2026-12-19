import { useState, useRef, useEffect } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { Show } from "meemaw";
import {
  ChevronDown,
  Search,
  VolumeX,
  Moon,
  LogOut,
  Settings,
  HelpCircle,
  FileText,
} from "@icons";
import { NavItem } from "@ui/components/nav-item";
import { ROUTES } from "@shared/constants/routes";
import { useTheme } from "@shared/context/theme-context";
import { useToast } from "@shared/context/toast-context";
import { useAuth } from "@shared/context/auth-context";
import { apiClient } from "@shared/services/api-client";
import { EP } from "@shared/constants/endpoints";
import { sseClient } from "@shared/services/sse-client";
import { cn } from "@shared/utils/cn";
import type { ReactNode } from "react";
import type { BusinessView, BranchView } from "../types/settings";
import sidebarToggleIcon from "@ui/assets/top-bar/sidebar-toggle.svg";
import searchIcon from "@ui/assets/top-bar/search.svg";
import soundIcon from "@ui/assets/top-bar/sound.svg";
import themeIcon from "@ui/assets/top-bar/theme.svg";
import switcherCheckIcon from "@ui/assets/branch-switcher/check.svg";
import businessDetailsIcon from "@ui/assets/branch-switcher/business-details.svg";
import manageStaffIcon from "@ui/assets/branch-switcher/manage-staff.svg";
import { chevronDownUrl } from "@ui/assets/reports";
import {
  MaskIcon,
  MobileTabBar,
  MobileTopBar,
  ReportsSubnav,
  TabletRail,
  useIsReportsRoute,
} from "./owner-nav";

interface OwnerShellProps {
  children: ReactNode;
  /** Plain title, or a breadcrumb node (e.g. Settings / Roles / Waiter). */
  pageTitle: ReactNode;
}

function HomeIcon() {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M3 12L12 3l9 9M5 10v9a1 1 0 001 1h4v-5h4v5h4a1 1 0 001-1v-9" />
    </svg>
  );
}
function OrdersIcon() {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
    </svg>
  );
}
function MenuIcon() {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M3 6h18M3 12h18M3 18h12" />
    </svg>
  );
}
function TablesIcon() {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <rect x="3" y="3" width="18" height="18" rx="2" />
      <path d="M3 9h18M3 15h18M9 3v18M15 3v18" />
    </svg>
  );
}
function FinanceIcon() {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M12 2v20M17 5H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6" />
    </svg>
  );
}
function ReportsIcon() {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M3 3v18h18M9 17V13M13 17V9M17 17V5" />
    </svg>
  );
}
function SettingsIconSvg() {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 010 2.83 2 2 0 01-2.83 0l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-4 0v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 010-2.83 2 2 0 012.83 0l.06.06a1.65 1.65 0 001.82.33H12a1.65 1.65 0 001-1.51V3a2 2 0 014 0v.09a1.65 1.65 0 001 1.51z" />
    </svg>
  );
}
function HelpIcon() {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <circle cx="12" cy="12" r="10" />
      <path d="M9.09 9a3 3 0 015.83 1c0 2-3 3-3 3M12 17h.01" />
    </svg>
  );
}

function buildNavItems(incomingOrdersCount: number) {
  return [
  { label: "Home", icon: <HomeIcon />, path: ROUTES.OWNER.DASHBOARD.absPath },
  {
    label: "Orders",
    icon: <OrdersIcon />,
    path: ROUTES.OWNER.ORDERS.absPath,
    badge: incomingOrdersCount > 0 ? incomingOrdersCount : undefined,
  },
  { label: "Menus", icon: <MenuIcon />, path: ROUTES.OWNER.MENU.absPath },
  {
    label: "Tables & QR",
    icon: <TablesIcon />,
    path: ROUTES.OWNER.TABLES.absPath,
  },
  {
    label: "Finance",
    icon: <FinanceIcon />,
    path: ROUTES.OWNER.PAYOUTS.absPath,
  },
  {
    label: "Reports",
    icon: <ReportsIcon />,
    path: ROUTES.OWNER.REPORTS.absPath,
    hasSubnav: true,
  },
  {
    label: "Settings",
    icon: <SettingsIconSvg />,
    path: ROUTES.OWNER.SETTINGS.absPath,
  },
  ];
}

function SearchModal({ onClose }: { onClose: () => void }) {
  const [query, setQuery] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-[200] flex items-start justify-center pt-[80px]">
      <div
        className="absolute inset-0 bg-[var(--color-overlay)]"
        onClick={onClose}
      />
      <div className="relative w-full max-w-[560px] mx-[16px] bg-[var(--color-panel-bg)] rounded-[16px] shadow-[var(--shadow-2)] overflow-hidden">
        <div className="flex items-center gap-[12px] px-[16px] py-[14px] border-b border-[var(--color-border-subtle)]">
          <Search
            size={18}
            className="text-[var(--color-text-muted)] shrink-0"
          />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search orders, menus, tables…"
            className="flex-1 bg-transparent text-[16px] text-[var(--color-text-primary)] placeholder-[var(--color-text-muted)] outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            className="shrink-0 px-[8px] py-[4px] rounded-[6px] bg-[var(--color-page-bg)] text-[12px] font-medium text-[var(--color-text-muted)] hover:bg-[var(--color-border-subtle)] transition-colors"
          >
            Esc
          </button>
        </div>
        <div className="px-[16px] py-[32px] flex items-center justify-center">
          <p className="text-[14px] text-[var(--color-text-disabled)]">
            {query ? `No results for "${query}"` : "Start typing to search…"}
          </p>
        </div>
      </div>
    </div>
  );
}

function AccountMenu({ onClose }: { onClose: () => void }) {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function onClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) onClose();
    }
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, [onClose]);

  return (
    <div
      ref={ref}
      className="absolute top-[calc(100%+8px)] right-0 w-[240px] bg-[var(--color-panel-bg)] border border-[var(--color-border-subtle)] rounded-[8px] shadow-[0_8px_12px_rgba(30,31,33,0.15),0_0_1px_rgba(30,31,33,0.31)] z-[100] overflow-hidden"
    >
      <div className="flex items-center gap-[12px] px-[16px] py-[16px] border-b border-[var(--color-border-subtle)]">
        <div className="w-[32px] h-[32px] rounded-full bg-[var(--color-text-primary)] flex items-center justify-center shrink-0">
          <span className="text-[16px] font-medium text-white leading-none">
            {(user?.name ?? "?").charAt(0).toUpperCase()}
          </span>
        </div>
        <div className="flex flex-col min-w-0">
          <p className="text-[14px] text-[var(--color-text-primary)] leading-[21.6px] truncate">
            {user?.name ?? "—"}
          </p>
          <p className="text-[14px] text-[var(--color-text-disabled)] leading-[21.6px]">
            {user?.email ?? ""}
          </p>
        </div>
      </div>

      <div className="flex flex-col p-[4px]">
        {[
          {
            icon: <Settings size={16} />,
            label: "Settings",
            action: () => {
              navigate(ROUTES.OWNER.SETTINGS.absPath);
              onClose();
            },
          },
          {
            icon: <HelpCircle size={16} />,
            label: "Support",
            action: () => {
              onClose();
            },
          },
          {
            icon: <FileText size={16} />,
            label: "Terms and Conditions",
            action: () => {
              onClose();
            },
          },
          {
            icon: <FileText size={16} />,
            label: "Privacy Policy",
            action: () => {
              onClose();
            },
          },
        ].map((item) => (
          <button
            key={item.label}
            type="button"
            onClick={item.action}
            className="w-full flex items-center gap-[10px] h-[32px] pl-[12px] pr-[8px] rounded-[6px] text-[14px] text-[var(--color-text-primary)] hover:bg-[var(--color-page-bg)] transition-colors"
          >
            <span className="text-[var(--color-text-muted)] shrink-0">
              {item.icon}
            </span>
            <span className="truncate">{item.label}</span>
          </button>
        ))}
      </div>

      <div className="border-t border-[var(--color-border-subtle)] p-[4px]">
        <button
          type="button"
          onClick={() => {
            onClose();
            logout();
            navigate(ROUTES.ONBOARDING.LOGIN.absPath);
          }}
          className="w-full flex items-center gap-[10px] h-[32px] pl-[12px] pr-[8px] rounded-[6px] text-[14px] text-[var(--color-text-primary)] hover:bg-[var(--color-page-bg)] transition-colors"
        >
          <LogOut size={16} className="text-[var(--color-text-muted)]" />
          Log out
        </button>
      </div>
    </div>
  );
}

function RestaurantSwitcher() {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();
  const { user } = useAuth();
  const [businessName, setBusinessName] = useState<string | null>(null);
  const [branchLine, setBranchLine] = useState<string | null>(null);

  useEffect(() => {
    apiClient
      .get<BusinessView>(EP.OWNER_BUSINESS_PROFILE)
      .then((b) => setBusinessName(b.name))
      .catch(() => {});
    const branchId = user?.homeBranchId;
    if (!branchId) return;
    apiClient
      .get<BranchView>(EP.OWNER_BUSINESS_BRANCH(branchId))
      .then((b) => setBranchLine([b.name, b.state].filter(Boolean).join(" · ")))
      .catch(() => {});
  }, [user?.homeBranchId]);

  useEffect(() => {
    function onClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node))
        setOpen(false);
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, []);

  const displayName = businessName ?? "Your restaurant";

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="flex items-center gap-[10px] p-[6px] rounded-[10px] mb-[12px] w-full hover:bg-[var(--color-action-ghost-hover)] transition-colors"
      >
        <div className="w-[28px] h-[28px] rounded-[8px] bg-[var(--color-brand-primary)] flex items-center justify-center shrink-0">
          <span className="text-[14px] font-semibold text-white leading-none">
            {displayName.charAt(0).toUpperCase()}
          </span>
        </div>
        <span className="flex-1 text-[14px] font-semibold text-[var(--color-text-primary)] leading-5 tracking-tight truncate text-left">
          {displayName}
        </span>
        <ChevronDown
          size={18}
          className={cn(
            "shrink-0 text-[var(--color-text-muted)] transition-transform",
            open && "rotate-180",
          )}
        />
      </button>

      <Show when={open}>
        <div
          role="menu"
          aria-label="Business"
          className="absolute left-0 top-[calc(100%-4px)] z-[100] flex w-[300px] flex-col gap-[2px] overflow-clip rounded-[12px] border border-[var(--color-border-subtle)] bg-[var(--color-panel-bg)] p-[6px] shadow-[0px_8px_24px_0px_#0000001f]"
        >
          <button
            type="button"
            role="menuitemradio"
            aria-checked="true"
            onClick={() => setOpen(false)}
            className="flex w-full shrink-0 items-center gap-[10px] rounded-[8px] bg-[#ececea] px-[10px] py-[8px] text-left"
          >
            <span className="flex min-w-0 flex-1 flex-col items-start gap-px overflow-clip">
              <span className="w-full text-[14px] font-semibold leading-[20px] text-[var(--color-text-primary)]">
                {displayName}
              </span>
              <span className="w-full text-[12px] leading-[16px] text-[var(--color-text-muted)]">
                {branchLine ?? "Main branch"}
              </span>
            </span>
            <img
              src={switcherCheckIcon}
              alt=""
              aria-hidden="true"
              width={16}
              height={16}
              className="block size-[16px] shrink-0"
            />
          </button>
          <div className="w-full shrink-0 py-[4px]" role="separator">
            <div className="h-px w-full bg-[var(--color-border-subtle)]" />
          </div>
          {[
            {
              label: "View business details",
              icon: businessDetailsIcon,
              to: ROUTES.OWNER.SETTINGS.absPath,
            },
            {
              label: "Manage staffs",
              icon: manageStaffIcon,
              to: ROUTES.OWNER.SETTINGS_STAFF.absPath,
            },
          ].map((a) => (
            <button
              key={a.label}
              type="button"
              role="menuitem"
              onClick={() => {
                setOpen(false);
                navigate(a.to);
              }}
              className="flex w-full shrink-0 items-center gap-[10px] overflow-clip rounded-[8px] px-[10px] py-[9px] text-left transition-colors hover:bg-[#ececea]"
            >
              <img
                src={a.icon}
                alt=""
                aria-hidden="true"
                width={16}
                height={16}
                className="block size-[16px] shrink-0"
              />
              <span className="whitespace-nowrap text-[14px] font-medium leading-[20px] text-[var(--color-brand-primary)]">
                {a.label}
              </span>
            </button>
          ))}
        </div>
      </Show>
    </div>
  );
}

export function OwnerShell({ children, pageTitle }: Readonly<OwnerShellProps>) {
  const { theme, toggleTheme } = useTheme();
  const { toast } = useToast();
  const { user } = useAuth();
  const [soundOn, setSoundOn] = useState(true);
  const [searchOpen, setSearchOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const accountRef = useRef<HTMLDivElement>(null);
  const onReports = useIsReportsRoute();
  const [reportsOpen, setReportsOpen] = useState(onReports);
  const [incomingOrdersCount, setIncomingOrdersCount] = useState(0);
  useEffect(() => {
    if (onReports) setReportsOpen(true);
  }, [onReports]);
  const showHelpSoon = () => toast("Help centre coming soon", "info");

  useEffect(() => {
    const branchId = user?.homeBranchId;
    if (!branchId) return;
    let cancelled = false;
    function poll() {
      apiClient
        .get<unknown[]>(`${EP.STAFF_BRANCH_ORDERS(branchId as string)}?status=incoming`)
        .then((orders) => {
          if (!cancelled) setIncomingOrdersCount(orders.length);
        })
        .catch(() => {});
    }
    poll();
    const id = window.setInterval(poll, 10_000);
    // Real-time: an incoming order or a status change updates the badge immediately over SSE,
    // instead of waiting up to 10s for the next poll tick.
    const unsubs = [
      sseClient.subscribe("order.order.created", poll),
      sseClient.subscribe("order.order.status_changed", poll),
    ];
    return () => {
      cancelled = true;
      window.clearInterval(id);
      unsubs.forEach((u) => u());
    };
  }, [user?.homeBranchId]);
  const navItems = buildNavItems(incomingOrdersCount);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        setSearchOpen(true);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  function toggleSound() {
    setSoundOn((v) => {
      toast(v ? "Sound alerts off" : "Sound alerts on", "info");
      return !v;
    });
  }

  return (
    <div className="flex h-screen bg-[var(--color-page-bg)] overflow-hidden">
      {/* Side nav */}
      <Show when={sidebarOpen}>
        <aside className="hidden w-[240px] shrink-0 h-full flex-col overflow-y-auto pt-[12px] pb-[16px] px-[12px] bg-[var(--color-page-bg)] lg:flex">
          <RestaurantSwitcher />

          <nav className="flex flex-col gap-[2px] flex-1">
            {navItems.map((item) => (
              <div key={item.path} className="relative">
                <NavLink
                  key={item.path}
                  to={item.path}
                  end={item.path === ROUTES.OWNER.MENU.absPath}
                  className="cursor-pointer"
                >
                  {({ isActive }) => (
                    <div className="relative">
                      <NavItem
                        icon={item.icon}
                        label={item.label}
                        badge={item.badge}
                        state={isActive ? "active" : "default"}
                        className={
                          "hasSubnav" in item ? "pr-[36px]" : undefined
                        }
                      />
                    </div>
                  )}
                </NavLink>
                {"hasSubnav" in item && (
                  <button
                    type="button"
                    aria-label={
                      reportsOpen
                        ? `Collapse ${item.label}`
                        : `Expand ${item.label}`
                    }
                    aria-expanded={reportsOpen}
                    aria-controls="reports-subnav"
                    onClick={() => setReportsOpen((v) => !v)}
                    className="absolute right-[6px] top-[8px] flex size-[24px] items-center justify-center rounded-[6px] transition-colors hover:bg-[var(--color-nav-item-active)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-border-focus)]"
                  >
                    <MaskIcon
                      src={chevronDownUrl}
                      size={16}
                      className={cn(
                        "text-[var(--color-text-muted)] transition-transform duration-150 motion-reduce:transition-none",
                        !reportsOpen && "-rotate-90",
                      )}
                    />
                  </button>
                )}
              </div>
            )).flatMap((link, i) =>
              "hasSubnav" in navItems[i] && reportsOpen
                ? [link, <ReportsSubnav key="reports-subnav" />]
                : [link],
            )}
          </nav>

          <div className="flex flex-col gap-[2px]">
            <NavLink
              to="https://help.servd.app"
              target="_blank"
              className="cursor-pointer"
              onClick={(e) => {
                e.preventDefault();
                showHelpSoon();
              }}
            >
              <NavItem icon={<HelpIcon />} label="Help centre" />
            </NavLink>
          </div>
        </aside>
        <TabletRail onHelp={showHelpSoon} />
      </Show>

      {/* Content area */}
      <div className="flex min-w-0 flex-1 flex-col h-full overflow-hidden md:pr-[12px] md:py-[12px]">
        <MobileTopBar onSearch={() => setSearchOpen(true)} />
        <div className="flex-1 min-h-0 bg-[var(--color-panel-bg)] md:rounded-[12px] flex flex-col overflow-hidden">
          {/* Top bar */}
          <header className="hidden h-[64px] shrink-0 items-center gap-[16px] pl-[16px] pr-[20px] md:flex">
            {/* Left: sidebar toggle + page title */}
            <div className="flex min-w-0 flex-1 items-center gap-[20px] overflow-clip">
              <button
                type="button"
                aria-label={sidebarOpen ? "Hide sidebar" : "Show sidebar"}
                aria-pressed={!sidebarOpen}
                onClick={() => setSidebarOpen((v) => !v)}
                className="flex size-[36px] shrink-0 items-center justify-center rounded-[8px] transition-colors hover:bg-[var(--color-page-bg)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-border-focus)]"
              >
                <img
                  src={sidebarToggleIcon}
                  alt=""
                  aria-hidden="true"
                  width={20}
                  height={20}
                  className="block size-[20px]"
                />
              </button>
              <p className="truncate whitespace-nowrap text-[14px] font-normal leading-[20px] tracking-[-0.056px] text-[var(--color-text-muted)]">
                {pageTitle}
              </p>
            </div>

            {/* Centre: global search */}
            <button
              type="button"
              aria-label="Search orders, menus, tables"
              aria-keyshortcuts="Meta+K Control+K"
              onClick={() => setSearchOpen(true)}
              className="flex shrink-0 items-center gap-[10px] overflow-clip rounded-[10px] px-[10px] py-[6px] text-left transition-colors hover:bg-[var(--color-page-bg)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-border-focus)]"
            >
              <img
                src={searchIcon}
                alt=""
                aria-hidden="true"
                width={18}
                height={18}
                className="block size-[18px] shrink-0"
              />
              <span className="hidden whitespace-nowrap text-[15px] font-normal leading-[20px] tracking-[-0.06px] text-[var(--color-text-primary)] md:inline">
                Search orders, menus, tables…
              </span>
              <span className="hidden shrink-0 rounded-[6px] bg-[#efefed] px-[6px] py-[2px] text-[12px] font-medium leading-[16px] whitespace-nowrap text-[var(--color-text-muted)] md:inline">
                ⌘ K
              </span>
            </button>

            {/* Right: sound, theme, account */}
            <div className="flex min-w-0 flex-1 items-center justify-end gap-[16px]">
              <button
                type="button"
                aria-label={
                  soundOn ? "Mute order alerts" : "Turn on order alerts"
                }
                aria-pressed={soundOn}
                onClick={toggleSound}
                className="flex size-[36px] shrink-0 items-center justify-center rounded-[8px] transition-colors hover:bg-[var(--color-page-bg)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-border-focus)]"
              >
                {soundOn ? (
                  <img
                    src={soundIcon}
                    alt=""
                    aria-hidden="true"
                    width={20}
                    height={20}
                    className="block size-[20px]"
                  />
                ) : (
                  <VolumeX
                    size={20}
                    aria-hidden="true"
                    className="text-[var(--color-text-muted)]"
                  />
                )}
              </button>

              <button
                type="button"
                aria-label={
                  theme === "light"
                    ? "Switch to dark mode"
                    : "Switch to light mode"
                }
                onClick={toggleTheme}
                className="flex size-[36px] shrink-0 items-center justify-center rounded-[8px] transition-colors hover:bg-[var(--color-page-bg)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-border-focus)]"
              >
                {theme === "light" ? (
                  <img
                    src={themeIcon}
                    alt=""
                    aria-hidden="true"
                    width={20}
                    height={20}
                    className="block size-[20px]"
                  />
                ) : (
                  <Moon
                    size={20}
                    aria-hidden="true"
                    className="text-[var(--color-brand-primary)]"
                  />
                )}
              </button>

              {/* Avatar + account menu */}
              <div ref={accountRef} className="relative">
                <button
                  type="button"
                  aria-label="Account"
                  aria-haspopup="menu"
                  aria-expanded={accountOpen}
                  onClick={() => setAccountOpen((v) => !v)}
                  className="flex size-[36px] shrink-0 items-center justify-center rounded-[8px] transition-colors hover:bg-[var(--color-page-bg)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-border-focus)]"
                >
                  <span className="flex size-[28px] items-center justify-center overflow-clip rounded-[99px] bg-[#fbe1ec] text-[12px] font-medium leading-[16px] text-[#a3245a]">
                    A
                  </span>
                </button>
                <Show when={accountOpen}>
                  <AccountMenu onClose={() => setAccountOpen(false)} />
                </Show>
              </div>
            </div>
          </header>

          {/* Page content */}
          <div className="flex-1 overflow-y-auto">{children}</div>
        </div>
        <MobileTabBar onHelp={showHelpSoon} incomingOrdersCount={incomingOrdersCount} />
      </div>

      {/* Search modal */}
      <Show when={searchOpen}>
        <SearchModal onClose={() => setSearchOpen(false)} />
      </Show>
    </div>
  );
}
