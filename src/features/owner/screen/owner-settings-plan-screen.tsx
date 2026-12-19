import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ROUTES } from "@shared/constants/routes";
import { cn } from "@shared/utils/cn";
import { formatMoney } from "@shared/utils/money";
import { apiClient } from "@shared/services/api-client";
import { EP } from "@shared/constants/endpoints";
import { useToast } from "@shared/context/toast-context";
import { ApiError } from "@shared/types/api-error";
import { resolveError } from "@shared/api/codes";
import type { BillingCycle, BillingView, PlanView } from "../types/billing";
import featureCheck from "@ui/assets/settings/feature-check-16.svg";
import compareYes from "@ui/assets/settings/compare-yes-18.svg";
import compareNo from "@ui/assets/settings/compare-no-16.svg";
import { FullScreenHeader, PillButton, T } from "./settings/shared";
import { setCurrentPlanCode } from "./settings/billing-data";

const RANK: Record<string, number> = { starter: 0, pro: 1, business: 2 };

const CYCLES: { id: BillingCycle; label: string; per: string }[] = [
  { id: "monthly", label: "Monthly", per: "month" },
  { id: "quarterly", label: "Quarterly", per: "quarter" },
  { id: "annual", label: "Annually", per: "year" },
];

/** Every plan's features/limits that are worth a row in the comparison table, in display order.
 * Keys match the real backend feature/limit map keys (confirmed live against GET /plans). */
const COMPARE: { label: string; kind: "feature" | "limit"; key: string }[] = [
  { label: "AI Snap menu", kind: "feature", key: "ai_snap" },
  { label: "CSV export", kind: "feature", key: "csv_export" },
  { label: "Priority support", kind: "feature", key: "priority_support" },
  { label: "Refund approvals", kind: "feature", key: "refund_approvals" },
  { label: "Split payments", kind: "feature", key: "splits" },
];

function limitLabel(n: number | undefined, unit: string) {
  if (n === undefined) return "—";
  return n < 0 ? `Unlimited ${unit}` : `${n} ${unit}`;
}

/** Billing · Change plan (Figma 208:59918). Full-screen, outside the dashboard shell. */
/**
 * @figma-screen Owner · Settings · Billing · Change plan
 * @figma-node   208:59918
 * @figma-url    https://www.figma.com/design/dsroCp3uKgv0ksHAbiB2en/Servd?node-id=208-59918
 * @figma-verified 2026-12-18
 * @route /owner/settings/billing/plan
 * @figma-note Change-subscription-plan screen (the Billing tab's "Change plan" action). Cancel-plan
 *   sibling frame is 208:60184. Plan prices now Money objects (NOTE-41 / FLAG-08).
 */
export function OwnerSettingsPlanScreen() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [billing, setBillingView] = useState<BillingView | null>(null);
  const [plans, setPlans] = useState<PlanView[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [cycle, setCycle] = useState<BillingCycle>("annual");
  const [selected, setSelected] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const [b, p] = await Promise.all([
          apiClient.get<BillingView>(EP.OWNER_BILLING),
          apiClient.get<PlanView[]>(EP.PLANS),
        ]);
        setBillingView(b);
        setPlans(p ?? []);
        setCycle(b.cycle);
        setSelected(b.plan.code);
      } catch (err) {
        toast(err instanceof ApiError ? resolveError(err).message : "Could not load plans.", "error");
      } finally {
        setLoading(false);
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const back = () => navigate(ROUTES.OWNER.SETTINGS_BILLING.absPath);

  if (loading || !billing) {
    return <p className="py-[96px] text-center text-[14px] text-[var(--color-text-muted)]">Loading plans…</p>;
  }

  const target = plans.find((p) => p.code === selected);
  const samePlanAndCycle = selected === billing.plan.code && cycle === billing.cycle;
  // FLAG-18: picking a plan clears a scheduled cancellation server-side, so when one is pending,
  // re-confirming the *same* plan/cycle is a real action (the owner's only way to undo the
  // cancellation) rather than a no-op — don't disable the button in that case.
  const undoingCancel = samePlanAndCycle && !!billing.cancelAtPeriodEnd;
  const isCurrent = samePlanAndCycle && !undoingCancel;
  const verb = undoingCancel
    ? "Keep"
    : target && RANK[target.code] > RANK[billing.plan.code]
      ? "Upgrade to"
      : target && RANK[target.code] < RANK[billing.plan.code]
        ? "Switch to"
        : "Stay on";
  const per = CYCLES.find((c) => c.id === cycle)!.per;

  async function confirm() {
    if (!target) return;
    setBusy(true);
    try {
      await apiClient.post<BillingView>(EP.OWNER_BILLING_PLAN, { planCode: target.code, cycle });
      setCurrentPlanCode(target.code);
      toast(
        undoingCancel ? "Cancellation undone — you're staying on this plan" : `You’re now on the ${target.name} plan`,
        "success",
      );
      back();
    } catch (err) {
      toast(err instanceof ApiError ? resolveError(err).message : "Could not change plan.", "error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="min-h-dvh bg-[var(--color-panel-bg)]">
      <FullScreenHeader crumb="Billing · Change plan" onClose={back} closeLabel="Close and go back to billing">
        <PillButton variant="primary" onClick={confirm} disabled={isCurrent || busy || !target}>
          {isCurrent
            ? "Current plan"
            : target && selected === billing.plan.code
              ? `Switch to ${CYCLES.find((c) => c.id === cycle)!.label.toLowerCase()}`
              : `${verb} ${target?.name ?? ""}`}
        </PillButton>
      </FullScreenHeader>

      <main className="mx-auto flex w-full max-w-[1128px] flex-col items-center gap-[28px] px-[24px] pb-[96px] pt-[48px]">
        <div className="flex flex-col items-center gap-[8px] text-center">
          <h1 className="text-[28px] font-medium leading-[36px] tracking-[-0.7px] text-[var(--color-text-primary)] sm:text-[34px] sm:leading-[42px] sm:tracking-[-0.85px]">
            Choose the right plan for your restaurant
          </h1>
          <p className={T.small}>
            Compare plans and pick what fits. You only pay the difference for the rest of this year.
          </p>
          {!billing.hasCard && billing.status !== "trialing" ? (
            <p className="rounded-[8px] bg-[var(--color-badge-bg)] px-[12px] py-[6px] text-[13px] text-[var(--color-brand-primary)]">
              Add a card under Billing before changing plans.
            </p>
          ) : null}
        </div>

        <div
          role="radiogroup"
          aria-label="Billing cycle"
          className="flex items-center gap-[4px] rounded-[9px] bg-[var(--color-kbd-bg)] p-[3px]"
        >
          {CYCLES.map((c) => {
            const active = cycle === c.id;
            return (
              <button
                key={c.id}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => setCycle(c.id)}
                className={cn(
                  "flex items-center gap-[8px] rounded-[7px] px-[12px] py-[6px] text-[14px] leading-[20px] tracking-[-0.056px]",
                  active
                    ? "bg-[var(--color-panel-bg)] text-[var(--color-text-primary)]"
                    : "text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)]",
                )}
              >
                {c.label}
                {c.id === "annual" ? (
                  <span className="rounded-[5px] bg-[#ddf3e4] px-[6px] py-[2px] text-[13px] leading-[18px] tracking-[-0.026px] text-[#1b6b3a]">
                    2 months free
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>

        <div className="grid w-full grid-cols-1 gap-[16px] md:grid-cols-3">
          {plans.map((p) => {
            const active = p.code === selected;
            const current = p.code === billing.plan.code;
            return (
              <div
                key={p.code}
                className={cn(
                  "flex flex-col overflow-hidden rounded-[14px]",
                  active ? "border-2 border-[var(--color-brand-primary)]" : "border border-[var(--color-border-subtle)]",
                )}
              >
                <div
                  className={cn(
                    "flex flex-col gap-[8px] border-b border-[var(--color-border-subtle)] px-[22px] pb-[20px] pt-[22px]",
                    active && "bg-[var(--color-badge-bg)]",
                  )}
                >
                  <div className="flex items-center gap-[8px]">
                    <h2 className={T.title}>{p.name} plan</h2>
                    {current ? (
                      <span className="rounded-[6px] bg-[var(--color-kbd-bg)] px-[7px] py-[2px] text-[13px] leading-[18px] tracking-[-0.026px] text-[var(--color-text-primary)]">
                        CURRENT PLAN
                      </span>
                    ) : null}
                  </div>
                  <div className="flex items-end gap-[6px] whitespace-nowrap">
                    <span className="text-[28px] font-medium leading-[38px] tracking-[-0.56px] text-[var(--color-text-primary)]">
                      {formatMoney(p.prices[cycle])}
                    </span>
                    <span className={T.small}>/ {per}</span>
                  </div>
                  <p className={T.small}>{limitLabel(p.limits.staff, "staff accounts")}</p>
                  <PillButton
                    variant={active ? "primary" : "outline"}
                    aria-pressed={active}
                    onClick={() => setSelected(p.code)}
                    className="w-full px-[16px]"
                  >
                    {current ? "Current plan" : "Select plan"}
                  </PillButton>
                </div>
                <div className="flex flex-col gap-[10px] px-[22px] pb-[22px] pt-[18px]">
                  <p className={T.label}>What’s included</p>
                  {[
                    limitLabel(p.limits.kitchens, "kitchen access"),
                    limitLabel(p.limits.staff, "staff accounts"),
                    limitLabel(p.limits.categories, "menu categories"),
                    limitLabel(p.limits.items, "menu items"),
                    limitLabel(p.limits.custom_roles, "custom staff roles"),
                  ].map((f) => (
                    <div key={f} className="flex items-center gap-[8px]">
                      <img src={featureCheck} alt="" className="size-[16px] shrink-0" />
                      <span className={T.body}>{f}</span>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>

        <h2 className="text-[34px] font-medium leading-[42px] tracking-[-0.85px] text-[var(--color-text-primary)]">
          Compare plans
        </h2>

        <div className="w-full overflow-x-auto rounded-[12px] border border-[var(--color-border-subtle)] bg-[var(--color-panel-bg)]">
          <table className="w-full min-w-[720px] border-collapse">
            <thead>
              <tr className="border-b border-[var(--color-border-subtle)]">
                <th scope="col" className="w-[42%] py-[12px] pl-[20px]">
                  <span className="sr-only">Feature</span>
                </th>
                {plans.map((p) => (
                  <th key={p.code} scope="col" className={cn(T.bodyMuted, "py-[12px] text-center font-normal")}>
                    {p.name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {COMPARE.map((row) => (
                <tr key={row.key} className="border-b border-[var(--color-border-subtle)] last:border-b-0">
                  <th scope="row" className={cn(T.body, "py-[12px] pl-[20px] text-left font-normal")}>
                    {row.label}
                  </th>
                  {plans.map((p) => {
                    const yes = p.features[row.key] === true;
                    return (
                      <td key={p.code} className="py-[12px] text-center">
                        <img
                          src={yes ? compareYes : compareNo}
                          alt={yes ? "Included" : "Not included"}
                          className={cn("inline-block align-middle", yes ? "size-[18px]" : "size-[16px]")}
                        />
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </main>
    </div>
  );
}
