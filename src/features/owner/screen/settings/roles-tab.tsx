import { useNavigate } from "react-router-dom";
import { ROUTES } from "@shared/constants/routes";
import plusSquare from "@ui/assets/settings/plus-square-16.svg";
import lock12 from "@ui/assets/settings/lock-12.svg";
import chevronRight from "@ui/assets/settings/chevron-right-18.svg";
import { useCurrentPlanCode } from "./billing-data";
import { CUSTOM_ROLE_LIMIT, useTeam } from "./team-data";
import { CustomBadge, RoleButton, peopleLabel } from "./roles-shared";

export const rolePath = (id: string) =>
  ROUTES.OWNER.SETTINGS_ROLE.absPath.replace(":roleId", id);

export function RolesTab() {
  const navigate = useNavigate();
  const { roles, staff } = useTeam();
  const plan = useCurrentPlanCode();

  const customCount = roles.filter((r) => r.kind === "custom").length;
  const unlimited = plan === "business";
  const noCustom = plan === "starter";
  const atLimit = !unlimited && customCount >= CUSTOM_ROLE_LIMIT;
  const canCreate = !noCustom && !atLimit;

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

      <div className="rounded-[12px] border border-[var(--color-border-subtle)] bg-[var(--color-page-bg)] px-[16px] py-[12px]">
        <p className="text-[14px] leading-[20px] text-[var(--color-text-muted)]">
          This page is still sample data — there's no real staff account behind any role yet (see
          notice.md), so role changes made here don't persist.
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
            ? `Pro includes up to ${CUSTOM_ROLE_LIMIT} custom roles. Delete one you no longer need, or move to Business for unlimited roles.`
            : "Build a role with exactly the permissions you need, like Supervisor or Bartender. Custom roles are on the Pro plan and above."}
        </p>
        <div className="flex flex-wrap gap-[10px] pt-[4px]">
          <RoleButton
            variant="primary"
            disabled={!canCreate}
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
          {atLimit ? (
            <RoleButton
              onClick={() =>
                navigate(ROUTES.OWNER.SETTINGS_BILLING_PLAN.absPath)
              }
            >
              See Business plan
            </RoleButton>
          ) : noCustom ? (
            <RoleButton
              onClick={() =>
                navigate(ROUTES.OWNER.SETTINGS_BILLING_PLAN.absPath)
              }
            >
              Compare plans
            </RoleButton>
          ) : null}
        </div>
      </section>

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
                    {r.kind === "owner" ? (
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
                    {r.description || "No description"}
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
