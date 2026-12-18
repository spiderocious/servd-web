import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ROUTES } from "@shared/constants/routes";
import { cn } from "@shared/utils/cn";
import { useToast } from "@shared/context/toast-context";
import { InlineSelect, PillButton, RowMenu, StatusPill, T } from "./shared";
import type { StatusTone } from "./shared";
import {
  AVATAR,
  BRANCHES,
  initials,
  roleName,
  team,
  useTeam,
} from "./team-data";
import type { AvatarTone, StaffStatus } from "./team-data";

const PAGE_SIZE = 7;
const COLS =
  "grid grid-cols-[330px_130px_140px_140px_minmax(66px,1fr)] items-center";

export const STATUS: Record<StaffStatus, { label: string; tone: StatusTone }> =
  {
    active: { label: "Active", tone: "green" },
    invited: { label: "Invited", tone: "blue" },
    disabled: { label: "Disabled", tone: "muted" },
  };

type Filter = "all" | StaffStatus;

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

export function StaffTab() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { staff, roles } = useTeam();
  const [filter, setFilter] = useState<Filter>("all");
  const [branch, setBranch] = useState("all");
  const [page, setPage] = useState(0);
  const [menuFor, setMenuFor] = useState<string | null>(null);

  const inBranch = useMemo(
    () =>
      staff.filter(
        (s) =>
          branch === "all" ||
          s.branch === branch ||
          s.branch === "All branches",
      ),
    [staff, branch],
  );
  const counts = {
    all: inBranch.length,
    active: inBranch.filter((s) => s.status === "active").length,
    invited: inBranch.filter((s) => s.status === "invited").length,
    disabled: inBranch.filter((s) => s.status === "disabled").length,
  };
  const rows = inBranch.filter((s) => filter === "all" || s.status === filter);
  const pages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
  const current = Math.min(page, pages - 1);
  const visible = rows.slice(
    current * PAGE_SIZE,
    current * PAGE_SIZE + PAGE_SIZE,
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
          This page is still sample data — there's no way yet for the backend to create a real
          staff login tied to a role, so invites, role changes and disable/enable here don't
          persist (see notice.md).
        </p>
      </div>

      <div className="flex w-full flex-wrap items-center gap-[10px] pb-[4px]">
        <div
          role="tablist"
          aria-label="Filter staff"
          className="flex gap-[4px] rounded-[9px] bg-[var(--color-kbd-bg)] p-[3px]"
        >
          {(["all", "active", "invited", "disabled"] as const).map((f) => {
            const active = filter === f;
            return (
              <button
                key={f}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  setFilter(f);
                  setPage(0);
                }}
                className={cn(
                  "flex items-start gap-[6px] whitespace-nowrap rounded-[7px] px-[12px] py-[6px]",
                  active
                    ? "bg-[var(--color-panel-bg)] text-[var(--color-text-primary)]"
                    : "text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)]",
                )}
              >
                <span className="text-[14px] leading-[20px] tracking-[-0.056px]">
                  {f === "all" ? "All" : STATUS[f].label}
                </span>
                <span className="text-[13px] leading-[18px] tracking-[-0.026px] text-[var(--color-text-muted)]">
                  {counts[f]}
                </span>
              </button>
            );
          })}
        </div>
        <div className="flex-1" />
        <InlineSelect
          aria-label="Branch"
          value={branch}
          onChange={(e) => {
            setBranch(e.target.value);
            setPage(0);
          }}
        >
          <option value="all">All branches</option>
          {BRANCHES.map((b) => (
            <option key={b}>{b}</option>
          ))}
        </InlineSelect>
      </div>

      <div className="w-full overflow-x-auto">
        <div role="table" aria-label="Staff" className="min-w-[806px]">
          <div
            role="row"
            className={cn(
              COLS,
              "border-b border-[var(--color-border-subtle)] py-[12px]",
            )}
          >
            {["Name", "Role", "Status", "Last active"].map((h) => (
              <span key={h} role="columnheader" className={T.bodyMuted}>
                {h}
              </span>
            ))}
            <span role="columnheader" aria-label="Actions" />
          </div>
          {visible.map((s) => {
            const isOwner = s.roleId === "owner";
            return (
              <div
                key={s.id}
                role="row"
                className={cn(
                  COLS,
                  "h-[45px] border-b border-[var(--color-border-subtle)]",
                )}
              >
                <span role="cell" className="pr-[12px]">
                  <Person name={s.name} sub={s.contact} tone={s.tone} />
                </span>
                <span role="cell" className={T.body}>
                  {roleName(roles, s.roleId)}
                </span>
                <span role="cell">
                  <StatusPill tone={STATUS[s.status].tone}>
                    {STATUS[s.status].label}
                  </StatusPill>
                </span>
                <span role="cell" className={T.body}>
                  {s.lastActive}
                </span>
                <span role="cell" className="flex justify-end">
                  {isOwner ? (
                    <RowMenu
                      open={menuFor === s.id}
                      onOpenChange={(o) => setMenuFor(o ? s.id : null)}
                      label={`Actions for ${s.name}`}
                      items={[
                        {
                          label: "Edit profile",
                          onSelect: () =>
                            navigate(ROUTES.OWNER.SETTINGS.absPath),
                        },
                        {
                          label: "Security settings",
                          onSelect: () =>
                            navigate(ROUTES.OWNER.SETTINGS_SECURITY.absPath),
                        },
                      ]}
                    />
                  ) : (
                    <RowMenu
                      open={menuFor === s.id}
                      onOpenChange={(o) => setMenuFor(o ? s.id : null)}
                      label={`Actions for ${s.name}`}
                      items={[
                        ...roles
                          .filter(
                            (r) => r.kind !== "owner" && r.id !== s.roleId,
                          )
                          .slice(0, 3)
                          .map((r) => ({
                            label: `Make ${r.name}`,
                            onSelect: () => {
                              team.updateStaff(s.id, { roleId: r.id });
                              toast(`${s.name} shown as ${r.name} here — doesn't persist yet (see notice.md)`, "info");
                            },
                          })),
                        s.status === "invited"
                          ? {
                              label: "Resend invite",
                              onSelect: () =>
                                toast(`Shown as sent here — invites don't persist yet (see notice.md)`, "info"),
                            }
                          : {
                              label:
                                s.status === "disabled"
                                  ? "Turn on access"
                                  : "Turn off access",
                              onSelect: () => {
                                team.updateStaff(s.id, {
                                  status:
                                    s.status === "disabled"
                                      ? "active"
                                      : "disabled",
                                });
                                toast(
                                  `${s.name} shown ${s.status === "disabled" ? "re-enabled" : "disabled"} here — doesn't persist yet (see notice.md)`,
                                  "info",
                                );
                              },
                            },
                        {
                          label: "Remove from team",
                          danger: true,
                          onSelect: () => {
                            team.removeStaff(s.id);
                            toast(`${s.name} shown removed here — doesn't persist yet (see notice.md)`, "info");
                          },
                        },
                      ]}
                    />
                  )}
                </span>
              </div>
            );
          })}
          {visible.length === 0 ? (
            <p
              className={cn(
                T.bodyMuted,
                "border-b border-[var(--color-border-subtle)] py-[24px] text-center",
              )}
            >
              No staff match these filters.
            </p>
          ) : null}
        </div>
      </div>

      <div className="flex w-full items-start gap-[16px] pt-[14px]">
        <p className={cn(T.small, "flex-1")}>
          Showing {visible.length} of {rows.length} staff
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
