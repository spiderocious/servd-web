import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ROUTES } from "@shared/constants/routes";
import { cn } from "@shared/utils/cn";
import { AVATAR, initials, roleName, toneForId, useTeam } from "./team-data";
import type { AvatarTone } from "./team-data";
import { PillButton, StatusPill, T } from "./shared";

const PAGE_SIZE = 7;
const COLS = "grid grid-cols-[330px_200px_minmax(66px,1fr)] items-center";

/** Real `UserView.status` isn't a documented enum — fall back to a plain label for anything else
 * the backend sends. */
export const STATUS: Record<string, { label: string; tone: "green" | "blue" | "muted" }> = {
  active: { label: "Active", tone: "green" },
};
const statusDisplay = (status: string) =>
  STATUS[status] ?? { label: status.charAt(0).toUpperCase() + status.slice(1), tone: "muted" as const };

export function Avatar({
  name,
  tone,
  size = 28,
  text,
}: {
  name: string;
  tone: AvatarTone;
  size?: number;
  text?: string;
}) {
  const c = AVATAR[tone];
  return (
    <span
      aria-hidden="true"
      className="flex shrink-0 items-center justify-center rounded-full text-[13px] leading-[18px] tracking-[-0.026px]"
      style={{ width: size, height: size, backgroundColor: c.bg, color: c.fg }}
    >
      {text ?? initials(name)}
    </span>
  );
}

export function Person({
  name,
  sub,
  tone,
  text,
}: {
  name: string;
  sub: string;
  tone: AvatarTone;
  text?: string;
}) {
  return (
    <div className="flex min-w-0 items-center gap-[10px]">
      <Avatar name={name} tone={tone} text={text} />
      <div className="flex min-w-0 flex-col gap-px">
        <p className={cn(T.label, "truncate")}>{name}</p>
        <p className={cn(T.small, "truncate")}>{sub}</p>
      </div>
    </div>
  );
}

// @figma-node 208:60437 — Owner · Settings · Staff & permissions (tab on /owner/settings/staff). Row
//   actions sub-frame 2163:15115. Wired to real /owner/staff + /owner/roles (NOTE-42); some ops disclosed
//   as unavailable (no staff disable/delete — FLAG-27).
export function StaffTab() {
  const navigate = useNavigate();
  const { staff, roles, loading, error } = useTeam();
  const [page, setPage] = useState(0);

  const pages = Math.max(1, Math.ceil(staff.length / PAGE_SIZE));
  const current = Math.min(page, pages - 1);
  const visible = useMemo(
    () => staff.slice(current * PAGE_SIZE, current * PAGE_SIZE + PAGE_SIZE),
    [staff, current],
  );

  return (
    <div className="flex flex-col">
      <div className="flex w-full flex-wrap items-center gap-[10px] pb-[16px] pt-[24px]">
        <div className="flex min-w-0 flex-1 flex-col gap-[4px]">
          <h2 className={T.title}>Staff</h2>
          <p className={T.small}>
            Invite your team and choose what each person can do.
          </p>
        </div>
        <PillButton
          onClick={() => navigate(ROUTES.OWNER.SETTINGS_ROLES.absPath)}
        >
          Edit roles
        </PillButton>
        <PillButton
          variant="primary"
          onClick={() => navigate(ROUTES.OWNER.SETTINGS_STAFF_INVITE.absPath)}
        >
          {"+  Invite staff"}
        </PillButton>
      </div>

      <div className="rounded-[12px] border border-[var(--color-border-subtle)] bg-[var(--color-page-bg)] px-[16px] py-[12px] mb-[16px]">
        <p className={T.small}>
          Changing someone's role, disabling their access or removing them isn't possible from
          here yet — the backend only supports inviting staff so far (see flagged.md FLAG-27).
        </p>
      </div>

      {error ? <p className={cn(T.small, "pb-[16px] text-[var(--color-text-danger)]")}>{error}</p> : null}

      <div className="w-full overflow-x-auto">
        <div role="table" aria-label="Staff" className="min-w-[670px]">
          <div
            role="row"
            className={cn(
              COLS,
              "border-b border-[var(--color-border-subtle)] py-[12px]",
            )}
          >
            {["Name", "Role"].map((h) => (
              <span key={h} role="columnheader" className={T.bodyMuted}>
                {h}
              </span>
            ))}
            <span role="columnheader" aria-label="Status" />
          </div>
          {loading ? (
            <p
              className={cn(
                T.bodyMuted,
                "border-b border-[var(--color-border-subtle)] py-[24px] text-center",
              )}
            >
              Loading staff…
            </p>
          ) : (
            visible.map((s) => (
              <div
                key={s.id}
                role="row"
                className={cn(
                  COLS,
                  "h-[45px] border-b border-[var(--color-border-subtle)]",
                )}
              >
                <span role="cell" className="pr-[12px]">
                  <Person name={s.name} sub={s.email ?? s.phone ?? "—"} tone={toneForId(s.id)} />
                </span>
                <span role="cell" className={T.body}>
                  {roleName(roles, s.roleId)}
                </span>
                <span role="cell">
                  <StatusPill tone={statusDisplay(s.status).tone}>
                    {statusDisplay(s.status).label}
                  </StatusPill>
                </span>
              </div>
            ))
          )}
          {!loading && visible.length === 0 ? (
            <p
              className={cn(
                T.bodyMuted,
                "border-b border-[var(--color-border-subtle)] py-[24px] text-center",
              )}
            >
              No staff yet — invite your first teammate.
            </p>
          ) : null}
        </div>
      </div>

      <div className="flex w-full items-start gap-[16px] pt-[14px]">
        <p className={cn(T.small, "flex-1")}>
          Showing {visible.length} of {staff.length} staff
        </p>
        {current > 0 ? (
          <button
            type="button"
            onClick={() => setPage(current - 1)}
            className={cn(
              T.bodyMuted,
              "hover:text-[var(--color-text-primary)]",
            )}
          >
            ‹ Previous
          </button>
        ) : null}
        {current < pages - 1 ? (
          <button
            type="button"
            onClick={() => setPage(current + 1)}
            className={cn(
              T.bodyMuted,
              "hover:text-[var(--color-text-primary)]",
            )}
          >
            Next ›
          </button>
        ) : null}
      </div>
      <div className="h-[42px]" />
    </div>
  );
}
