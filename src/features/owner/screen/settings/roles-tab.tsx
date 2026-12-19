import { useNavigate } from "react-router-dom";
import { ROUTES } from "@shared/constants/routes";
import plusSquare from "@ui/assets/settings/plus-square-16.svg";
import lock12 from "@ui/assets/settings/lock-12.svg";
import chevronRight from "@ui/assets/settings/chevron-right-18.svg";
import { CUSTOM_ROLE_LIMIT, roleDescription, useTeam } from "./team-data";
import { CustomBadge, RoleButton, peopleLabel } from "./roles-shared";

export const rolePath = (id: string) =>
  ROUTES.OWNER.SETTINGS_ROLE.absPath.replace(":roleId", id);

// @figma-node 208:63484 — Owner · Settings · Roles (tab on /owner/settings/roles). Rich role-creation
//   flow designed in section "Servd · Role creation" (2222:17163) + per-role detail e.g. Waiter 2220:17031.
//   Wired to real /owner/roles (NOTE-42).
export function RolesTab() {
  const navigate = useNavigate();
  const { roles, staff, loading } = useTeam();

  const customCount = roles.filter((r) => r.kind === "custom").length;
  const atLimit = customCount >= CUSTOM_ROLE_LIMIT;

  return (
    <div className="flex w-full flex-col gap-[20px] pt-[28px]">
      <div className="flex flex-col gap-[4px]">
        <h2 className="text-[22px] font-semibold leading-[28px] text-[var(--color-text-primary)]">
          Roles
        </h2>
        <p className="text-[14px] leading-[20px] text-[var(--color-text-muted)]">
          Add or customise roles to control what each person on your team can
          see and do.
        </p>
      </div>

      <section
        aria-label="Custom roles"
        className="flex w-full flex-col gap-[12px] rounded-[16px] border border-[var(--color-border-subtle)] bg-[var(--color-panel-bg)] px-[24px] py-[22px]"
      >
        <h3 className="text-[16px] font-semibold leading-[22px] text-[var(--color-text-primary)]">
          {atLimit
            ? `${customCount} of ${CUSTOM_ROLE_LIMIT} custom roles used`
            : "Create a custom role"}
        </h3>
        <p className="text-[14px] leading-[20px] text-[var(--color-text-muted)]">
          {atLimit
            ? `You've reached the limit of ${CUSTOM_ROLE_LIMIT} custom roles. Edit an existing one instead.`
            : "Build a role with exactly the permissions you need, like Supervisor or Bartender."}
        </p>
        <div className="flex flex-wrap gap-[10px] pt-[4px]">
          <RoleButton
            variant="primary"
            disabled={atLimit}
            onClick={() => navigate(ROUTES.OWNER.SETTINGS_ROLE_NEW.absPath)}
          >
            <img
              src={plusSquare}
              alt=""
              aria-hidden="true"
              className="size-[16px]"
            />
            Create role
          </RoleButton>
        </div>
      </section>

      {loading ? (
        <p className="py-[24px] text-center text-[14px] text-[var(--color-text-muted)]">
          Loading roles…
        </p>
      ) : null}

      <ul
        aria-label="Roles"
        className="flex w-full flex-col overflow-hidden rounded-[16px] border border-[var(--color-border-subtle)] bg-[var(--color-panel-bg)] [&>*+*]:border-t [&>*+*]:border-[var(--color-border-subtle)]"
      >
        {roles.map((r) => {
          const count = staff.filter((s) => s.roleId === r.id).length;
          return (
            <li key={r.id}>
              <button
                type="button"
                onClick={() => navigate(rolePath(r.id))}
                className="flex w-full items-center gap-[16px] px-[24px] py-[18px] text-left transition-colors hover:bg-[var(--color-page-bg)] focus-visible:bg-[var(--color-page-bg)] focus-visible:outline-none"
              >
                <span className="flex min-w-0 flex-1 flex-col gap-[4px]">
                  <span className="flex items-center gap-[8px]">
                    <span className="text-[16px] font-semibold leading-[22px] text-[var(--color-text-primary)]">
                      {r.name}
                    </span>
                    {r.kind === "owner" || r.kind === "builtin" ? (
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
                    ) : null}
                    {r.kind === "custom" ? <CustomBadge /> : null}
                  </span>
                  <span className="text-[14px] leading-[20px] text-[var(--color-text-muted)]">
                    {roleDescription(r) ?? "No description"}
                  </span>
                </span>
                <span className="shrink-0 whitespace-nowrap text-[13px] font-medium leading-[18px] text-[var(--color-text-muted)]">
                  {peopleLabel(count)}
                </span>
                <img
                  src={chevronRight}
                  alt=""
                  aria-hidden="true"
                  className="size-[18px] shrink-0"
                />
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
