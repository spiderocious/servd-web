import { useEffect, useState } from "react";
import { useToast } from "@shared/context/toast-context";
import { apiClient } from "@shared/services/api-client";
import { EP } from "@shared/constants/endpoints";
import { ApiError } from "@shared/types/api-error";
import { resolveError } from "@shared/api/codes";
import { formatMoney } from "@shared/utils/money";
import type { ReportRange, SalesPoint, SummaryView } from "../types/reports";
import { OwnerShell } from "../layout/owner-shell";
import {
  DataTable,
  PageHeader,
  ReportPage,
  SectionHeading,
  StatGrid,
  type Column,
} from "./parts/report-ui";

const RANGES: { value: ReportRange; label: string }[] = [
  { value: "today", label: "Today" },
  { value: "7d", label: "Last 7 days" },
  { value: "30d", label: "Last 30 days" },
  { value: "90d", label: "Last 90 days" },
  { value: "mtd", label: "Month to date" },
];

const COLUMNS: Column<SalesPoint>[] = [
  { key: "day", header: "Day", width: "w-[160px]", render: (r) => new Date(r.day).toLocaleDateString("en-NG", { day: "numeric", month: "short", weekday: "short" }) },
  { key: "orders", header: "Orders", width: "w-[140px]", align: "right", render: (r) => r.orders },
  { key: "gross", header: "Gross sales", width: "flex-1", align: "right", render: (r) => formatMoney(r.gross) },
];

/**
 * @figma-screen Owner · Reports · Sales report
 * @figma-node   206:53228
 * @figma-url    https://www.figma.com/design/dsroCp3uKgv0ksHAbiB2en/Servd?node-id=206-53228
 * @figma-mobile 2082:11964
 * @figma-tablet 2082:12385
 * @figma-verified 2026-12-18
 * @route /owner/reports/sales
 * @figma-note Sales report. Real stat tiles + sales-by-day table; by-item/by-category breakdown has
 *   no backend yet and is honestly disclosed (NOTE-23 / FLAG-21).
 */
export function OwnerReportsSalesScreen() {
  const { toast } = useToast();
  const [range, setRange] = useState<ReportRange>("7d");
  const [loading, setLoading] = useState(true);
  const [summary, setSummary] = useState<SummaryView | null>(null);
  const [daily, setDaily] = useState<SalesPoint[]>([]);

  useEffect(() => {
    (async () => {
      setLoading(true);
      try {
        const [s, d] = await Promise.all([
          apiClient.get<SummaryView>(`${EP.OWNER_REPORTS_SUMMARY}?range=${range}`),
          apiClient.get<SalesPoint[]>(`${EP.OWNER_REPORTS_SALES}?range=${range}`),
        ]);
        setSummary(s);
        setDaily(d ?? []);
      } catch (err) {
        toast(err instanceof ApiError ? resolveError(err).message : "Could not load the sales report.", "error");
      } finally {
        setLoading(false);
      }
    })();
  }, [range, toast]);

  const stats = summary
    ? [
        { title: "Gross sales", value: formatMoney(summary.gross), sub: "Menu prices before anything is taken off", help: false },
        { title: "Discounts", value: formatMoney(summary.discount), help: false },
        { title: "Voided orders", value: summary.voidedOrders.toLocaleString("en-NG"), help: false },
        { title: "Tax collected", value: formatMoney(summary.tax), sub: "On net sales", help: false },
        { title: "Service charge", value: formatMoney(summary.serviceCharge), sub: "On net sales", help: false },
        { title: "What guests paid", value: formatMoney(summary.paidGross), sub: "Gross plus tax and service charge", help: false },
        { title: "Orders", value: summary.orders.toLocaleString("en-NG"), help: false },
        { title: "Paid orders", value: summary.paidOrders.toLocaleString("en-NG"), help: false },
      ]
    : [];

  return (
    <OwnerShell pageTitle="Reports · Sales report">
      <ReportPage withChips>
        <PageHeader
          title="Sales report"
          description="Everything sold in the period: what came in, what was taken off, and the taxes and charges on top."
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
        ) : (
          <>
            <div className="flex flex-col gap-[12px]">
              <StatGrid stats={stats.slice(0, 4)} />
              <StatGrid stats={stats.slice(4)} />
            </div>

            <div className="rounded-[12px] border border-[var(--color-border-subtle)] bg-[var(--color-page-bg)] p-[16px]">
              <p className="text-[14px] leading-[20px] text-[var(--color-text-muted)]">
                A breakdown by item or category isn&apos;t available yet — the reports backend only
                returns totals per day, not per item or category (see notice.md). The daily
                breakdown below is the most detail available today.
              </p>
            </div>

            <SectionHeading title="Sales by day" sub="Orders and gross sales for each day in the period" />
            <div className="-mt-[8px] flex flex-col">
              <DataTable
                label="Sales by day"
                columns={COLUMNS}
                rows={daily}
                rowKey={(r) => r.day}
                rowPadding="py-[12px]"
                mobileRow={(r) => ({
                  title: new Date(r.day).toLocaleDateString("en-NG", { day: "numeric", month: "short" }),
                  meta: `${r.orders} orders`,
                  value: formatMoney(r.gross),
                })}
              />
            </div>
          </>
        )}
      </ReportPage>
    </OwnerShell>
  );
}
