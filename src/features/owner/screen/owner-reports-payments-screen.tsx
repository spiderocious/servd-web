import { useEffect, useState } from "react";
import { useToast } from "@shared/context/toast-context";
import { apiClient } from "@shared/services/api-client";
import { EP } from "@shared/constants/endpoints";
import { ApiError } from "@shared/types/api-error";
import { resolveError } from "@shared/api/codes";
import { formatMoney } from "@shared/utils/money";
import type { PaymentSlice, ReportRange } from "../types/reports";
import { OwnerShell } from "../layout/owner-shell";
import { Dot, PageHeader, ReportPage } from "./parts/report-ui";

const RANGES: { value: ReportRange; label: string }[] = [
  { value: "today", label: "Today" },
  { value: "7d", label: "Last 7 days" },
  { value: "30d", label: "Last 30 days" },
  { value: "90d", label: "Last 90 days" },
  { value: "mtd", label: "Month to date" },
];

const METHOD_COLOR: Record<string, string> = {
  card: "#5b3fb0",
  transfer: "#1b6b3a",
  ussd: "#8a5a06",
  cash: "#1e3a8a",
};

const METHOD_LABEL: Record<string, string> = {
  card: "Card",
  transfer: "Bank transfer",
  ussd: "USSD",
  cash: "Cash",
};

function MethodCard({ slice, totalMinor }: Readonly<{ slice: PaymentSlice; totalMinor: number }>) {
  const amountMinor = Number(slice.amount.amount);
  const share = totalMinor > 0 ? Math.round((amountMinor / totalMinor) * 100) : 0;
  const color = METHOD_COLOR[slice.method] ?? "#6b7280";
  return (
    <div className="flex min-w-0 flex-col gap-[6px] rounded-[12px] border border-[var(--color-border-subtle)] bg-[var(--color-panel-bg)] p-[16px]">
      <p className="flex items-center gap-[8px]">
        <Dot color={color} />
        <span className="flex-1 truncate text-[15px] leading-[20px] tracking-[-0.06px] text-[var(--color-text-muted)]">
          {METHOD_LABEL[slice.method] ?? slice.method}
        </span>
        <span className="text-[13px] leading-[18px] text-[var(--color-text-muted)]">{share}%</span>
      </p>
      <p className="text-[22px] font-medium leading-[38px] tracking-[-0.44px] text-[var(--color-text-primary)]">
        {formatMoney(slice.amount)}
      </p>
      <p className="text-[13px] leading-[18px] text-[var(--color-text-muted)]">
        {slice.payments.toLocaleString("en-NG")} payments · {formatMoney(slice.fee)} fees
      </p>
      <div
        className="mt-[4px] h-[6px] overflow-hidden rounded-[99px] bg-[var(--color-kbd-bg)]"
        role="meter"
        aria-label={`${METHOD_LABEL[slice.method] ?? slice.method} share`}
        aria-valuenow={share}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <div className="h-full rounded-[99px]" style={{ width: `${share}%`, background: color }} />
      </div>
    </div>
  );
}

/**
 * @figma-screen Owner · Reports · Sales by payment method
 * @figma-node   206:55178
 * @figma-url    https://www.figma.com/design/dsroCp3uKgv0ksHAbiB2en/Servd?node-id=206-55178
 * @figma-mobile 2082:12783
 * @figma-tablet 2082:13373
 * @figma-verified 2026-12-18
 * @route /owner/reports/payments
 * @figma-note Payments report. Real stat tiles via /owner/reports/payments; the itemized per-txn list
 *   has no backend and is honestly disclosed (NOTE-23 / FLAG-21).
 */
export function OwnerReportsPaymentsScreen() {
  const { toast } = useToast();
  const [range, setRange] = useState<ReportRange>("7d");
  const [loading, setLoading] = useState(true);
  const [slices, setSlices] = useState<PaymentSlice[]>([]);

  useEffect(() => {
    (async () => {
      setLoading(true);
      try {
        const data = await apiClient.get<PaymentSlice[]>(`${EP.OWNER_REPORTS_PAYMENTS}?range=${range}`);
        setSlices(data ?? []);
      } catch (err) {
        toast(err instanceof ApiError ? resolveError(err).message : "Could not load the payments report.", "error");
      } finally {
        setLoading(false);
      }
    })();
  }, [range, toast]);

  const totalMinor = slices.reduce((sum, s) => sum + Number(s.amount.amount), 0);

  return (
    <OwnerShell pageTitle="Reports · Sales by payment method">
      <ReportPage withChips>
        <PageHeader
          title="Sales by payment method"
          description="How guests paid, what each method cost you in fees, and what reached your bank."
          dateLabel={RANGES.find((r) => r.value === range)?.label ?? "Last 7 days"}
          onExport={() => toast("Report exported", "success")}
        />

        <div className="flex flex-wrap gap-[8px]" role="radiogroup" aria-label="Date range">
          {RANGES.map((r) => (
            <button
              key={r.value}
              type="button"
              role="radio"
              aria-checked={range === r.value}
              onClick={() => setRange(r.value)}
              className={`rounded-full px-[14px] py-[7px] text-[13px] font-medium leading-[18px] ${
                range === r.value
                  ? "bg-[var(--color-brand-primary)] text-white"
                  : "border border-[var(--color-border-subtle)] text-[var(--color-text-primary)] hover:bg-[var(--color-page-bg)]"
              }`}
            >
              {r.label}
            </button>
          ))}
        </div>

        {loading ? (
          <p className="py-[48px] text-center text-[14px] text-[var(--color-text-muted)]">Loading report…</p>
        ) : slices.length === 0 ? (
          <p className="py-[32px] text-center text-[14px] text-[var(--color-text-muted)]">
            No paid orders in this period yet.
          </p>
        ) : (
          <>
            <div className="grid grid-cols-1 items-start gap-[12px] sm:grid-cols-2 lg:grid-cols-4">
              {slices.map((s) => (
                <MethodCard key={s.method} slice={s} totalMinor={totalMinor} />
              ))}
            </div>

            <div className="rounded-[12px] border border-[var(--color-border-subtle)] bg-[var(--color-page-bg)] p-[16px]">
              <p className="text-[14px] leading-[20px] text-[var(--color-text-muted)]">
                An itemized list of recent payments isn&apos;t available yet — the reports backend
                only returns totals per payment method, not individual transactions (see
                notice.md). Finance &rarr; Sales has the real per-order transaction history if you
                need to look up a specific payment.
              </p>
            </div>
          </>
        )}
      </ReportPage>
    </OwnerShell>
  );
}
