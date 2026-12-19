import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ROUTES } from "@shared/constants/routes";
import { cn } from "@shared/utils/cn";
import { formatMoney } from "@shared/utils/money";
import { apiClient } from "@shared/services/api-client";
import { EP } from "@shared/constants/endpoints";
import { useToast } from "@shared/context/toast-context";
import { useAuth } from "@shared/context/auth-context";
import { ApiError } from "@shared/types/api-error";
import { resolveError } from "@shared/api/codes";
import { isMockUrl } from "@shared/services/payment-launcher";
import type { BillingView, CardSetupView, InvoiceView } from "../../types/billing";
import downloadIcon from "@ui/assets/settings/download-16.svg";
import { Dialog, PillButton, StatusPill, T } from "./shared";
import { setCurrentPlanCode } from "./billing-data";

function dateLabel(iso: string) {
  return new Date(iso).toLocaleDateString("en-NG", { day: "numeric", month: "short", year: "numeric" });
}

const INVOICE_STATUS: Record<string, { tone: "green" | "amber" | "pink" | "muted"; label: string }> = {
  paid: { tone: "green", label: "Paid" },
  open: { tone: "amber", label: "Open" },
  failed: { tone: "pink", label: "Failed" },
  void: { tone: "muted", label: "Void" },
};

const HISTORY_COLS = "grid grid-cols-[160px_300px_140px_136px_minmax(90px,1fr)] items-center";

// @figma-node 208:59098 — Owner · Settings · Billing (tab on /owner/settings/billing). Sub-frames:
//   change plan 208:59918, cancel plan 208:60184. Pause/Resume narrower than mock (NOTE-20); card update
//   wired via /owner/billing/card/initiate (NOTE-37).
export function BillingTab() {
  const { toast } = useToast();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [billing, setBilling] = useState<BillingView | null>(null);
  const [invoices, setInvoices] = useState<InvoiceView[]>([]);
  const [loading, setLoading] = useState(true);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [cardBusy, setCardBusy] = useState(false);

  async function load() {
    try {
      const [b, inv] = await Promise.all([
        apiClient.get<BillingView>(EP.OWNER_BILLING),
        apiClient.get<InvoiceView[]>(EP.OWNER_BILLING_INVOICES),
      ]);
      setBilling(b);
      setInvoices(inv ?? []);
      setCurrentPlanCode(b.plan.code);
    } catch (err) {
      toast(err instanceof ApiError ? resolveError(err).message : "Could not load billing.", "error");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (loading) {
    return <p className="py-[48px] text-center text-[14px] text-[var(--color-text-muted)]">Loading billing…</p>;
  }
  if (!billing) return null;

  const cycleName = billing.cycle === "annual" ? "Annual" : billing.cycle === "quarterly" ? "Quarterly" : "Monthly";
  const isPaused = billing.status === "paused";
  const isCancelling = billing.cancelAtPeriodEnd;
  const isActive = billing.status === "active" && !isCancelling;

  // FLAG-02: hosted add-card. The dev mock provider tokenizes synchronously (authRef comes back
  // straight away), so there's nothing to launch in that case — just store it. A real PSP never
  // returns authRef here; it arrives later via webhook, so the only thing to do is launch hostedUrl
  // and let the owner come back once they're done (a billing re-fetch on next load picks it up).
  async function addCard() {
    setCardBusy(true);
    try {
      const setup = await apiClient.post<CardSetupView>(EP.OWNER_BILLING_CARD_INITIATE, { email: user?.email ?? "" });
      if (setup.authRef) {
        const updated = await apiClient.post<BillingView>(EP.OWNER_BILLING_CARD, {
          authRef: setup.authRef,
          provider: billing?.provider ?? "",
        });
        setBilling(updated);
        toast("Card saved", "success");
        return;
      }
      if (setup.hostedUrl && !isMockUrl(setup.hostedUrl)) {
        window.location.assign(setup.hostedUrl);
        return;
      }
      toast("Could not open the add-card page.", "error");
    } catch (err) {
      toast(err instanceof ApiError ? resolveError(err).message : "Could not start adding a card.", "error");
    } finally {
      setCardBusy(false);
    }
  }

  async function pause() {
    setBusy(true);
    try {
      const updated = await apiClient.post<BillingView>(EP.OWNER_BILLING_PAUSE, { months: 3 });
      setBilling(updated);
      setCancelOpen(false);
      toast("Billing paused for 3 months", "success");
    } catch (err) {
      toast(err instanceof ApiError ? resolveError(err).message : "Could not pause billing.", "error");
    } finally {
      setBusy(false);
    }
  }

  async function cancel() {
    setBusy(true);
    try {
      const updated = await apiClient.post<BillingView>(EP.OWNER_BILLING_CANCEL, {});
      setBilling(updated);
      setCancelOpen(false);
      toast(
        `${billing!.plan.name} plan cancelled. It stays active until ${
          updated.currentPeriodEnd ? dateLabel(updated.currentPeriodEnd) : "the end of this period"
        }`,
        "info",
      );
    } catch (err) {
      toast(err instanceof ApiError ? resolveError(err).message : "Could not cancel the plan.", "error");
    } finally {
      setBusy(false);
    }
  }

  async function resume() {
    setBusy(true);
    try {
      const updated = await apiClient.post<BillingView>(EP.OWNER_BILLING_RESUME, {});
      setBilling(updated);
      toast(`${updated.plan.name} plan resumed`, "success");
    } catch (err) {
      toast(err instanceof ApiError ? resolveError(err).message : "Could not resume billing.", "error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col">
      <div className="flex w-full flex-col gap-[16px] pb-[16px] pt-[24px] sm:flex-row sm:items-center sm:gap-[10px]">
        <div className="flex min-w-0 flex-1 flex-col gap-[4px]">
          <div className="flex items-center gap-[10px]">
            <h2 className="text-[34px] font-medium leading-[42px] tracking-[-0.85px] text-[var(--color-text-primary)]">
              {billing.plan.name} plan
            </h2>
            <span className="rounded-[6px] bg-[var(--color-badge-bg)] px-[7px] py-[2px] text-[13px] leading-[18px] tracking-[-0.026px] text-[var(--color-brand-primary)]">
              {cycleName.toUpperCase()}
            </span>
            {billing.status === "trialing" ? <StatusPill tone="blue">Trial</StatusPill> : null}
            {isPaused ? <StatusPill tone="amber">Paused</StatusPill> : null}
            {isCancelling ? (
              <StatusPill tone="amber">
                Ends {billing.currentPeriodEnd ? dateLabel(billing.currentPeriodEnd) : "soon"}
              </StatusPill>
            ) : null}
            {billing.status === "past_due" ? <StatusPill tone="pink">Payment failed</StatusPill> : null}
          </div>
          <p className={T.small}>
            {isPaused
              ? `Billing paused${billing.pausedUntil ? ` until ${dateLabel(billing.pausedUntil)}` : ""}`
              : isCancelling
                ? `Active until ${billing.currentPeriodEnd ? dateLabel(billing.currentPeriodEnd) : "—"}`
                : billing.currentPeriodEnd
                  ? `Next bill on ${dateLabel(billing.currentPeriodEnd)}`
                  : billing.trialEndsAt
                    ? `Trial ends ${dateLabel(billing.trialEndsAt)}`
                    : "—"}
          </p>
        </div>
        {isPaused ? (
          <PillButton onClick={resume} disabled={busy}>
            Resume plan
          </PillButton>
        ) : isCancelling ? null : (
          <PillButton onClick={() => setCancelOpen(true)} disabled={busy}>
            Cancel plan
          </PillButton>
        )}
        <PillButton
          variant="primary"
          onClick={() => navigate(ROUTES.OWNER.SETTINGS_BILLING_PLAN.absPath)}
        >
          Change plan
        </PillButton>
      </div>

      <div className="flex w-full flex-col overflow-hidden rounded-[12px] border border-[var(--color-border-subtle)] bg-[var(--color-panel-bg)] sm:h-[100px] sm:flex-row">
        {[
          { label: "Billing cycle", value: cycleName },
          {
            label: "Next bill date",
            value: isActive && billing.currentPeriodEnd ? dateLabel(billing.currentPeriodEnd) : "—",
          },
          {
            label: "Next bill amount",
            value: isActive ? formatMoney(billing.price) : formatMoney({ ...billing.price, amount: 0 }),
          },
        ].map((s, i) => (
          <div
            key={s.label}
            className={cn(
              "flex min-w-0 flex-1 flex-col gap-[14px] px-[20px] py-[18px]",
              i > 0 && "border-t border-[var(--color-border-subtle)] sm:border-l sm:border-t-0",
            )}
          >
            <p className="whitespace-nowrap text-[15px] leading-[20px] tracking-[-0.06px] text-[var(--color-text-muted)]">
              {s.label}
            </p>
            <p className="whitespace-nowrap text-[24px] font-medium leading-[38px] tracking-[-0.48px] text-[var(--color-text-primary)]">
              {s.value}
            </p>
          </div>
        ))}
      </div>

      <div className="h-[56px]" />

      <div className="flex w-full flex-col gap-[12px] sm:flex-row">
        <InfoCard
          label="Payment method"
          value={billing.hasCard ? `On file via ${billing.provider}` : "No card on file"}
          meta={billing.hasCard ? "Recurs automatically each period" : "Required before changing plans"}
          action={cardBusy ? "Opening…" : "Update"}
          onAction={addCard}
          disabled={cardBusy}
        />
      </div>

      <div className="h-[28px]" />
      <h2 className={T.title}>Billing history</h2>

      {invoices.length === 0 ? (
        <p className={cn(T.small, "py-[20px]")}>No invoices yet.</p>
      ) : (
        <div className="w-full overflow-x-auto">
          <div role="table" aria-label="Billing history" className="min-w-[860px]">
            <div
              role="row"
              className={cn(HISTORY_COLS, "border-b border-[var(--color-border-subtle)] py-[12px]")}
            >
              <span role="columnheader" className={T.bodyMuted}>Date</span>
              <span role="columnheader" className={T.bodyMuted}>Period</span>
              <span role="columnheader" className={cn(T.bodyMuted, "text-right")}>Amount</span>
              <span role="columnheader" className={T.bodyMuted}>Status</span>
              <span role="columnheader" aria-label="Download" />
            </div>
            {invoices.map((inv) => {
              const status = INVOICE_STATUS[inv.status] ?? INVOICE_STATUS.open;
              return (
                <div
                  key={inv.id}
                  role="row"
                  className={cn(HISTORY_COLS, "border-b border-[var(--color-border-subtle)] py-[12px]")}
                >
                  <span role="cell" className={T.body}>{dateLabel(inv.createdAt)}</span>
                  <span role="cell" className={T.body}>
                    {dateLabel(inv.periodStart)} – {dateLabel(inv.periodEnd)}
                  </span>
                  <span role="cell" className={cn(T.body, "text-right")}>{formatMoney(inv.amount)}</span>
                  <span role="cell" className="flex h-[20px] items-center pl-[16px]">
                    <StatusPill tone={status.tone}>{status.label}</StatusPill>
                  </span>
                  <span role="cell" className="flex justify-end">
                    {inv.pdfRef ? (
                      <a
                        href={inv.pdfRef}
                        target="_blank"
                        rel="noreferrer"
                        aria-label={`Download invoice ${inv.id} as PDF`}
                        className="flex items-center gap-[6px] rounded-[6px] text-[14px] font-medium leading-[20px] tracking-[-0.056px] text-[var(--color-brand-primary)] hover:underline"
                      >
                        <img src={downloadIcon} alt="" className="size-[16px]" />
                        PDF
                      </a>
                    ) : (
                      <span className={T.small}>Not available</span>
                    )}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <CancelPlanDialog
        open={cancelOpen}
        planName={billing.plan.name}
        busy={busy}
        onClose={() => setCancelOpen(false)}
        onPause={pause}
        onCancel={cancel}
      />
    </div>
  );
}

function InfoCard({
  label,
  value,
  meta,
  action,
  onAction,
  disabled,
}: {
  label: string;
  value: string;
  meta: string;
  action: string;
  onAction: () => void;
  disabled?: boolean;
}) {
  return (
    <div className="flex h-[100px] min-w-0 flex-1 items-center gap-[12px] rounded-[12px] border border-[var(--color-border-subtle)] bg-[var(--color-panel-bg)] p-[18px]">
      <div className="flex min-w-0 flex-1 flex-col gap-[3px]">
        <p className={T.small}>{label}</p>
        <p className={cn(T.label, "truncate")}>{value}</p>
        <p className={cn(T.small, "truncate")}>{meta}</p>
      </div>
      <PillButton onClick={onAction} disabled={disabled}>{action}</PillButton>
    </div>
  );
}

/* ── Cancel plan (208:60404) ─────────────────────────────── */

function CancelPlanDialog({
  open,
  planName,
  busy,
  onClose,
  onPause,
  onCancel,
}: {
  open: boolean;
  planName: string;
  busy: boolean;
  onClose: () => void;
  onPause: () => void;
  onCancel: () => void;
}) {
  return (
    <Dialog
      open={open}
      title={`Cancel your ${planName} plan?`}
      onClose={onClose}
      footer={
        <>
          <PillButton onClick={onClose} disabled={busy}>Keep my plan</PillButton>
          <PillButton variant="danger" onClick={onCancel} disabled={busy}>
            Cancel plan
          </PillButton>
        </>
      }
    >
      <p className={T.bodyMuted}>
        Your plan stays active until the end of this billing period. After that, guests can’t order
        from your table QR codes and the kitchen screen stops getting orders. Menus, sales history
        and reports are kept for 12 months.
      </p>
      <div className="flex w-full items-start gap-[10px] rounded-[10px] bg-[var(--color-badge-bg)] px-[14px] py-[12px]">
        <div className="flex min-w-0 flex-1 flex-col gap-[2px]">
          <p className="text-[15px] leading-[20px] tracking-[-0.06px] text-[var(--color-brand-primary)]">
            Closing for a while?
          </p>
          <p className="text-[13px] leading-[18px] tracking-[-0.026px] text-[var(--color-text-primary)]">
            Pause billing for up to 3 months instead. Your QR codes and menus stay ready.
          </p>
        </div>
        <button
          type="button"
          onClick={onPause}
          disabled={busy}
          className="shrink-0 whitespace-nowrap text-[14px] font-medium leading-[20px] tracking-[-0.056px] text-[var(--color-brand-primary)] hover:underline disabled:opacity-50"
        >
          Pause plan
        </button>
      </div>
    </Dialog>
  );
}
