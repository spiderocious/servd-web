import { useNavigate, useParams } from "react-router-dom";
import { Navigate } from "react-router-dom";
import { ROUTES } from "@shared/constants/routes";
import { cn } from "@shared/utils/cn";
import { PERMISSION_GROUPS, roleDescription, toneForId, useTeam } from "./settings/team-data";
import { T } from "./settings/shared";
import { Avatar } from "./settings/staff-tab";
import lock12 from "@ui/assets/settings/lock-12.svg";
import {
  CustomBadge,
  PERMISSION_ICON,
  RoleButton,
  RoleHeading,
  RolePage,
  TOTAL_PERMISSIONS,
  peopleLabel,
} from "./settings/roles-shared";

const card =
  "flex w-full flex-col overflow-hidden rounded-[16px] border border-[var(--color-border-subtle)] bg-[var(--color-panel-bg)]";

/**
 * Role summary: opens when a role is picked in Settings → Roles.
 * Shows who has the role and what it allows at a glance, with the two
 * follow-up actions (Update staff, Edit role) up top.
 */
/**
 * @figma-screen Owner · Settings · Role detail
 * @figma-node   2220:17031
 * @figma-url    https://www.figma.com/design/dsroCp3uKgv0ksHAbiB2en/Servd?node-id=2220-17031
 * @figma-verified 2026-12-18
 * @route /owner/settings/roles/:roleId
 * @figma-note A single role's detail/permission view. Figma example is "Roles · Waiter" (2220:17031);
 *   related states in section "Servd · Role creation" (2222:17163) e.g. view-only 2224:18965, owner
 *   locked 2224:19253, delete-with-people 2223:18346. Wired to real /owner/roles (NOTE-42).
 */
export function OwnerSettingsRoleScreen() {
  const { roleId } = useParams();
  const navigate = useNavigate();
  const { roles, staff, loading } = useTeam();

  const role = roles.find((r) => r.id === roleId);
  if (!loading && !role) {
    return <Navigate to={ROUTES.OWNER.SETTINGS_ROLES.absPath} replace />;
  }
  if (!role) return null;

  const isOwner = role.kind === "owner";
  const isImmutable = role.kind === "owner" || role.kind === "builtin";
  const members = staff.filter((s) => s.roleId === role.id);
  const on = new Set(role.permissions);
  const editPath = ROUTES.OWNER.SETTINGS_ROLE_EDIT.absPath.replace(
    ":roleId",
    role.id,
  );

  const stats = [
    { label: "People", value: peopleLabel(members.length) },
    {
      label: "Permissions",
      value: isOwner
        ? "Everything"
        : `${role.permissions.length} of ${TOTAL_PERMISSIONS}`,
    },
    {
      label: "Branches",
      value: isOwner
        ? "All branches"
        : role.branchOnly
          ? "Own branches only"
          : "All branches",
    },
  ];

  return (
    <RolePage crumb={role.name}>
      <RoleHeading
        title={role.name}
        subtitle={roleDescription(role) ?? "No description"}
        badge={
          role.kind === "custom" ? (
            <CustomBadge />
          ) : isImmutable ? (
            <span className="flex items-center gap-[4px] rounded-full bg-[var(--color-kbd-bg)] px-[8px] py-[2px]">
              <img
                src={lock12}
                alt=""
                aria-hidden="true"
                className="size-[12px]"
              />
              <span className="text-[11px] font-medium leading-[14px] text-[var(--color-text-muted)]">
                Can't be changed
              </span>
            </span>
          ) : null
        }
      >
        {isImmutable ? (
          <RoleButton onClick={() => navigate(editPath)}>
            View permissions
          </RoleButton>
        ) : (
          <RoleButton variant="primary" onClick={() => navigate(editPath)}>
            Edit role
          </RoleButton>
        )}
      </RoleHeading>

      <dl className="grid w-full grid-cols-1 overflow-hidden rounded-[16px] border border-[var(--color-border-subtle)] bg-[var(--color-panel-bg)] sm:grid-cols-3 max-sm:[&>*+*]:border-t sm:[&>*+*]:border-l [&>*+*]:border-[var(--color-border-subtle)]">
        {stats.map((s) => (
          <div
            key={s.label}
            className="flex flex-col gap-[2px] px-[20px] py-[16px]"
          >
            <dt className={T.small}>{s.label}</dt>
            <dd className="text-[16px] font-semibold leading-[22px] text-[var(--color-text-primary)]">
              {s.value}
            </dd>
          </div>
        ))}
      </dl>

      <div className="grid w-full grid-cols-1 items-start gap-[20px] lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <section aria-labelledby="role-people" className={card}>
          <header className="flex items-center gap-[12px] bg-[var(--color-page-bg)] px-[20px] py-[12px]">
            <h2
              id="role-people"
              className="flex-1 text-[13px] font-semibold leading-[18px] text-[var(--color-text-primary)]"
            >
              People with this role
            </h2>
            <span className="text-[13px] font-medium leading-[18px] text-[var(--color-text-muted)]">
              {members.length}
            </span>
          </header>
          {members.length === 0 ? (
            <div className="flex flex-col items-start gap-[12px] border-t border-[var(--color-border-subtle)] px-[20px] py-[20px]">
              <p className={T.bodyMuted}>
                No one has this role yet. Invite someone into it, or move an existing staff
                member over by inviting them again (there's no reassign action yet — see
                flagged.md FLAG-27/FLAG-28).
              </p>
              <RoleButton onClick={() => navigate(ROUTES.OWNER.SETTINGS_STAFF_INVITE.absPath)}>
                Invite staff
              </RoleButton>
            </div>
          ) : (
            <ul>
              {members.map((m) => (
                <li
                  key={m.id}
                  className="flex items-center gap-[12px] border-t border-[var(--color-border-subtle)] px-[20px] py-[12px]"
                >
                  <Avatar name={m.name} tone={toneForId(m.id)} />
                  <span className="flex min-w-0 flex-1 flex-col gap-px">
                    <span className={cn(T.label, "truncate")}>{m.name}</span>
                    <span className={cn(T.small, "truncate")}>
                      {m.email ?? m.phone ?? "—"}
                    </span>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section aria-labelledby="role-access" className={card}>
          <header className="flex items-center gap-[12px] bg-[var(--color-page-bg)] px-[20px] py-[12px]">
            <h2
              id="role-access"
              className="flex-1 text-[13px] font-semibold leading-[18px] text-[var(--color-text-primary)]"
            >
              What they can do
            </h2>
            <button
              type="button"
              onClick={() => navigate(editPath)}
              className="text-[13px] font-medium leading-[18px] text-[var(--color-brand-primary)] hover:underline"
            >
              {isOwner ? "See all" : "Change"}
            </button>
          </header>
          {PERMISSION_GROUPS.map((g) => {
            const enabled = g.permissions.filter((p) => on.has(p.id));
            return (
              <div
                key={g.id}
                className="flex flex-col gap-[8px] border-t border-[var(--color-border-subtle)] px-[20px] py-[14px]"
              >
                <p className="flex items-baseline gap-[8px]">
                  <span className="text-[14px] font-medium leading-[20px] text-[var(--color-text-primary)]">
                    {g.name}
                  </span>
                  <span className={T.small}>
                    {enabled.length} of {g.permissions.length}
                  </span>
                </p>
                {enabled.length === 0 ? (
                  <p className={T.small}>No access</p>
                ) : (
                  <ul className="flex flex-wrap gap-[6px]">
                    {enabled.map((p) => (
                      <li
                        key={p.id}
                        className="flex items-center gap-[6px] rounded-full bg-[var(--color-kbd-bg)] py-[3px] pl-[8px] pr-[10px]"
                      >
                        <img
                          src={PERMISSION_ICON[p.id]}
                          alt=""
                          aria-hidden="true"
                          className="size-[14px]"
                        />
                        <span className="text-[13px] leading-[18px] text-[var(--color-text-primary)]">
                          {p.name}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            );
          })}
        </section>
      </div>
    </RolePage>
  );
}
