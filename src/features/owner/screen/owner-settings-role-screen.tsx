import { useState } from "react";
import { Navigate, useNavigate, useParams } from "react-router-dom";
import { ROUTES } from "@shared/constants/routes";
import { cn } from "@shared/utils/cn";
import { useToast } from "@shared/context/toast-context";
import alertX22 from "@ui/assets/settings/alert-x-22.svg";
import lock12 from "@ui/assets/settings/lock-12.svg";
import { PERMISSION_GROUPS, team, useTeam } from "./settings/team-data";
import { Field, RowMenu, SelectInput, StatusPill, T } from "./settings/shared";
import { Avatar, STATUS } from "./settings/staff-tab";
import {
  AssignPeopleDialog,
  ConfirmModal,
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
export function OwnerSettingsRoleScreen() {
  const { roleId } = useParams();
  const navigate = useNavigate();
  const { toast } = useToast();
  const { roles, staff } = useTeam();
  const [assignOpen, setAssignOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [moveTo, setMoveTo] = useState("waiter");

  const role = roles.find((r) => r.id === roleId);
  if (!role) {
    return <Navigate to={ROUTES.OWNER.SETTINGS_ROLES.absPath} replace />;
  }

  const isOwner = role.kind === "owner";
  const members = staff.filter((s) => s.roleId === role.id);
  const on = new Set(role.permissions);
  const editPath = ROUTES.OWNER.SETTINGS_ROLE_EDIT.absPath.replace(
    ":roleId",
    role.id,
  );
  const moveTargets = roles.filter(
    (r) => r.id !== role.id && r.kind !== "owner",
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
        subtitle={role.description || "No description yet"}
        badge={
          role.kind === "custom" ? (
            <CustomBadge />
          ) : isOwner ? (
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
        {isOwner ? (
          <RoleButton onClick={() => navigate(editPath)}>
            View permissions
          </RoleButton>
        ) : (
          <>
            <RoleButton onClick={() => setAssignOpen(true)}>
              Update staff
            </RoleButton>
            <RoleButton variant="primary" onClick={() => navigate(editPath)}>
              Edit role
            </RoleButton>
          </>
        )}
        {role.kind === "custom" ? (
          <RowMenu
            open={menuOpen}
            onOpenChange={setMenuOpen}
            label={`More actions for ${role.name}`}
            items={[
              {
                label: "Delete role",
                danger: true,
                onSelect: () => {
                  setMoveTo(moveTargets[0]?.id ?? "waiter");
                  setDeleteOpen(true);
                },
              },
            ]}
          />
        ) : null}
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
                No one has this role yet. Move people over from their current
                role.
              </p>
              <RoleButton onClick={() => setAssignOpen(true)}>
                Assign people
              </RoleButton>
            </div>
          ) : (
            <ul>
              {members.map((m) => (
                <li
                  key={m.id}
                  className="flex items-center gap-[12px] border-t border-[var(--color-border-subtle)] px-[20px] py-[12px]"
                >
                  <Avatar name={m.name} tone={m.tone} />
                  <span className="flex min-w-0 flex-1 flex-col gap-px">
                    <span className={cn(T.label, "truncate")}>{m.name}</span>
                    <span className={cn(T.small, "truncate")}>
                      {m.branch} · {m.contact}
                    </span>
                  </span>
                  <StatusPill tone={STATUS[m.status].tone}>
                    {STATUS[m.status].label}
                  </StatusPill>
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

      <AssignPeopleDialog
        open={assignOpen}
        role={role}
        roles={roles}
        staff={staff}
        onClose={() => setAssignOpen(false)}
        onAssign={(ids) => {
          ids.forEach((id) => team.updateStaff(id, { roleId: role.id }));
          setAssignOpen(false);
          toast(`${peopleLabel(ids.length)} shown moved to ${role.name} here — doesn't persist yet (see notice.md)`, "info");
        }}
      />

      <ConfirmModal
        open={deleteOpen}
        icon={alertX22}
        title={`Delete ${role.name}?`}
        body={
          members.length > 0
            ? `${peopleLabel(members.length)} ${members.length === 1 ? "has" : "have"} this role. Pick a role to move them to. They get its permissions the next time their app refreshes.`
            : "No one has this role, so nobody's access changes. This frees up a custom role slot."
        }
        extra={
          members.length > 0 ? (
            <Field label="Move people to" htmlFor="role-move-to">
              <SelectInput
                id="role-move-to"
                value={moveTo}
                onChange={(e) => setMoveTo(e.target.value)}
              >
                {moveTargets.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name}
                  </option>
                ))}
              </SelectInput>
            </Field>
          ) : null
        }
        cancelLabel="Keep role"
        confirmLabel="Delete role"
        danger
        onCancel={() => setDeleteOpen(false)}
        onConfirm={() => {
          team.removeRole(role.id, moveTo);
          toast(`${role.name} shown deleted here — doesn't persist yet (see notice.md)`, "info");
          navigate(ROUTES.OWNER.SETTINGS_ROLES.absPath);
        }}
      />
    </RolePage>
  );
}
