import type { ReactNode } from "react";
import { NavLink, useLocation } from "react-router-dom";
import { ROUTES } from "@shared/constants/routes";
import { cn } from "@shared/utils/cn";
import { OwnerShell } from "../layout/owner-shell";
import { ProfileTab } from "./settings/profile-tab";
import { PreferencesTab } from "./settings/preferences-tab";
import { TaxesTab } from "./settings/taxes-tab";
import { StaffTab } from "./settings/staff-tab";
import { SecurityTab } from "./settings/security-tab";
import { AuditLogTab } from "./settings/audit-tab";
import { BillingTab } from "./settings/billing-tab";
import { RolesTab } from "./settings/roles-tab";

const TABS = [
  {
    label: "Profile",
    to: ROUTES.OWNER.SETTINGS.absPath,
    Component: ProfileTab,
  },
  {
    label: "Preferences",
    to: ROUTES.OWNER.SETTINGS_PREFERENCES.absPath,
    Component: PreferencesTab,
  },
  {
    label: "Taxes",
    to: ROUTES.OWNER.SETTINGS_TAXES.absPath,
    Component: TaxesTab,
  },
  {
    label: "Billing",
    to: ROUTES.OWNER.SETTINGS_BILLING.absPath,
    Component: BillingTab,
  },
  {
    label: "Staff & permissions",
    to: ROUTES.OWNER.SETTINGS_STAFF.absPath,
    Component: StaffTab,
  },
  {
    label: "Roles",
    to: ROUTES.OWNER.SETTINGS_ROLES.absPath,
    Component: RolesTab,
  },
  {
    label: "Security",
    to: ROUTES.OWNER.SETTINGS_SECURITY.absPath,
    Component: SecurityTab,
  },
  {
    label: "Audit log",
    to: ROUTES.OWNER.SETTINGS_AUDIT.absPath,
    Component: AuditLogTab,
  },
];

/**
 * @figma-screen Owner · Settings (shell / tab host)
 * @figma-node   208:56622
 * @figma-url    https://www.figma.com/design/dsroCp3uKgv0ksHAbiB2en/Servd?node-id=208-56622
 * @figma-verified 2026-12-18
 * @route /owner/settings (+ /preferences /taxes /billing /staff /roles /security /audit-log)
 * @figma-note Shell that hosts 8 settings tabs. Each tab has its own one-line @figma-node marker in
 *   screen/settings/*-tab.tsx: Profile 208:56622, Preferences 208:57348, Taxes 208:58142, Billing
 *   208:59098, Staff 208:60437, Roles 208:63484, Security 208:61409, Audit log 208:62141. Primary node
 *   here is the default (Profile) tab. Figma page "Business owner" → section "Servd · Settings" (208:56621).
 */
export function OwnerSettingsScreen() {
  const { pathname } = useLocation();
  const path = pathname.replace(/\/$/, "");
  const active = TABS.find((t) => t.to === path) ?? TABS[0];
  const Tab = active.Component;

  return (
    <OwnerShell pageTitle="Settings">
      <SettingsPage>
        <nav
          aria-label="Settings sections"
          className="mb-[20px] w-full overflow-x-auto"
        >
          <ul className="flex min-w-max gap-[8px] border-b border-[var(--color-border-subtle)]">
            {TABS.map((t) => {
              const isActive = t === active;
              return (
                <li key={t.to}>
                  <NavLink
                    to={t.to}
                    end
                    aria-current={isActive ? "page" : undefined}
                    className={cn(
                      "-mb-px block whitespace-nowrap border-b-2 px-[8px] py-[10px] text-[14px] leading-[20px] tracking-[-0.056px] transition-colors",
                      isActive
                        ? "border-[var(--color-brand-primary)] font-semibold text-[var(--color-text-primary)]"
                        : "border-transparent font-medium text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)]",
                    )}
                  >
                    {t.label}
                  </NavLink>
                </li>
              );
            })}
          </ul>
        </nav>
        <Tab />
      </SettingsPage>
    </OwnerShell>
  );
}

/** Page chrome shared by every settings screen: title, subtitle, centred column. */
export function SettingsPage({ children }: { children: ReactNode }) {
  return (
    <div className="mx-auto w-full max-w-[1188px] px-[24px] pb-[24px] pt-[48px] lg:px-[96px]">
      <h1 className="text-[36px] font-medium leading-[44px] tracking-[-0.9px] text-[var(--color-text-primary)] lg:text-[44px] lg:leading-[52px] lg:tracking-[-1.1px]">
        Settings
      </h1>
      <p className="mb-[20px] mt-[20px] text-[15px] leading-[20px] tracking-[-0.06px] text-[var(--color-text-muted)]">
        Manage your restaurant, team, billing and security.
      </p>
      {children}
    </div>
  );
}
