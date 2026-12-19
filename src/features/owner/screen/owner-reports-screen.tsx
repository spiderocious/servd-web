import { useEffect, useState } from "react";
import { Show } from "meemaw";
import { Link } from "react-router-dom";
import { useToast } from "@shared/context/toast-context";
import { ROUTES } from "@shared/constants/routes";
import { apiClient } from "@shared/services/api-client";
import { EP } from "@shared/constants/endpoints";
import { ApiError } from "@shared/types/api-error";
import { resolveError } from "@shared/api/codes";
import { formatMoney } from "@shared/utils/money";
import type { ItemSales, ItemSalesView, ReportRange, SalesPoint, SummaryComparison } from "../types/reports";
import { OwnerShell } from "../layout/owner-shell";
import {
  DataTable,
  PageHeader,
  ReportPage,
  SectionHeading,
  StatCard,
  type Column,
  type Stat,
} from "./parts/report-ui";

const RANGES: { value: ReportRange; label: string; deltaLabel: string }[] = [
  { value: "today", label: "Today", deltaLabel: "vs yesterday" },
  { value: "7d", label: "Last 7 days", deltaLabel: "vs prev. 7 days" },
  { value: "30d", label: "Last 30 days", deltaLabel: "vs prev. 30 days" },
  { value: "90d", label: "Last 90 days", deltaLabel: "vs prev. 90 days" },
  { value: "mtd", label: "Month to date", deltaLabel: "vs same days last month" },
];

/** FLAG-21: formats a signed % delta into the Stat shape; null (zero previous base) renders "—". */
function deltaStat(pct: number | null): Pick<Stat, "delta" | "deltaNegative"> {
  if (pct === null) return { delta: "—" };
  return { delta: `${Math.abs(pct).toFixed(1)}%`, deltaNegative: pct < 0 };
}

const COLUMNS: Column<SalesPoint>[] = [
  { key: "day", header: "Day", width: "w-[160px]", render: (r) => new Date(r.day).toLocaleDateString("en-NG", { day: "numeric", month: "short" }) },
  { key: "orders", header: "Orders", width: "w-[120px]", align: "right", render: (r) => r.orders },
  { key: "gross", header: "Gross sales", width: "flex-1", align: "right", render: (r) => formatMoney(r.gross) },
];

const ITEM_COLUMNS: Column<ItemSales>[] = [
  { key: "name", header: "Item", width: "flex-1", render: (r) => r.name },
  { key: "qty", header: "Qty sold", width: "w-[120px]", align: "right", render: (r) => r.qty.toLocaleString("en-NG") },
  { key: "orders", header: "Orders", width: "w-[120px]", align: "right", render: (r) => r.orders.toLocaleString("en-NG") },
  { key: "gross", header: "Gross sales", width: "w-[140px]", align: "right", render: (r) => formatMoney(r.gross) },
];

/**
 * @figma-screen Owner · Reports · Summary
 * @figma-node   206:52279
 * @figma-url    https://www.figma.com/design/dsroCp3uKgv0ksHAbiB2en/Servd?node-id=206-52279
 * @figma-mobile 2082:10447
 * @figma-tablet 2082:10798
 * @figma-verified 2026-12-18
 * @route /owner/reports
 * @figma-note Reports summary with range picker. Wired to real /owner/reports/summary (+/compare,
 *   /sales/items) (NOTE-23/36). The bespoke 12-month GrossSalesChart was dropped for an honest
 *   sales-by-day table (NOTE-23). Figma section "Reports" (206:52278).
 */
export function OwnerReportsScreen() {
  const { toast } = useToast();
  const [range, setRange] = useState<ReportRange>("7d");
  const [loading, setLoading] = useState(true);
  const [compare, setCompare] = useState<SummaryComparison | null>(null);
  const [daily, setDaily] = useState<SalesPoint[]>([]);
  const [items, setItems] = useState<ItemSalesView | null>(null);

  useEffect(() => {
    (async () => {
      setLoading(true);
      try {
        const [c, d, i] = await Promise.all([
          apiClient.get<SummaryComparison>(`${EP.OWNER_REPORTS_SUMMARY_COMPARE}?range=${range}`),
          apiClient.get<SalesPoint[]>(`${EP.OWNER_REPORTS_SALES}?range=${range}`),
          apiClient.get<ItemSalesView>(`${EP.OWNER_REPORTS_SALES_ITEMS}?range=${range}&top=5`),
        ]);
        setCompare(c);
        setDaily(d ?? []);
        setItems(i);
      } catch (err) {
        toast(err instanceof ApiError ? resolveError(err).message : "Could not load the report summary.", "error");
      } finally {
        setLoading(false);
      }
    })();
  }, [range, toast]);

  const deltaLabel = RANGES.find((r) => r.value === range)?.deltaLabel ?? "vs prev. period";
  const summary = compare?.current ?? null;
  const stats: Stat[] = summary
    ? [
        { title: "Orders", value: summary.orders.toLocaleString("en-NG"), deltaLabel, ...deltaStat(compare?.deltas.orders ?? null) },
        { title: "Gross sales", value: formatMoney(summary.gross), help: false, deltaLabel, ...deltaStat(compare?.deltas.gross ?? null) },
        {
          title: "What guests paid",
          value: formatMoney(summary.paidGross),
          sub: `${summary.paidOrders.toLocaleString("en-NG")} paid orders`,
          help: false,
          deltaLabel,
          ...deltaStat(compare?.deltas.paidGross ?? null),
        },
        { title: "Voided orders", value: summary.voidedOrders.toLocaleString("en-NG"), help: false },
      ]
    : [];

  return (
    <OwnerShell pageTitle="Reports">
      <ReportPage withChips>
        <PageHeader
          title="Report summary"
          description="A quick read on how the restaurant is doing. Open a report on the left for the full detail."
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
            <div className="grid grid-cols-1 gap-[12px] sm:grid-cols-2 lg:grid-cols-4">
              {stats.map((s) => (
                <StatCard key={s.title} stat={s} className="h-full" />
              ))}
            </div>

            <Show when={!!items && items.items.length > 0}>
              <div className="grid grid-cols-1 gap-[12px] sm:grid-cols-2">
                <div className="rounded-[12px] border border-[var(--color-border-subtle)] bg-[var(--color-panel-bg)] p-[16px]">
                  <p className="text-[13px] leading-[18px] text-[var(--color-text-muted)]">Best seller</p>
                  <p className="pt-[4px] text-[16px] font-medium leading-[22px] text-[var(--color-text-primary)]">
                    {items?.top?.name ?? "—"}
                  </p>
                  <Show when={!!items?.top}>
                    <p className="pt-[2px] text-[13px] leading-[18px] text-[var(--color-text-muted)]">
                      {items?.top?.qty.toLocaleString("en-NG")} sold · {formatMoney(items?.top?.gross ?? { amount: 0, currency: "NGN", currencyCode: "NGN" })}
                    </p>
                  </Show>
                </div>
                <div className="rounded-[12px] border border-[var(--color-border-subtle)] bg-[var(--color-panel-bg)] p-[16px]">
                  <p className="text-[13px] leading-[18px] text-[var(--color-text-muted)]">Lowest seller</p>
                  <p className="pt-[4px] text-[16px] font-medium leading-[22px] text-[var(--color-text-primary)]">
                    {items?.lowest?.name ?? "—"}
                  </p>
                  <Show when={!!items?.lowest}>
                    <p className="pt-[2px] text-[13px] leading-[18px] text-[var(--color-text-muted)]">
                      {items?.lowest?.qty.toLocaleString("en-NG")} sold · {formatMoney(items?.lowest?.gross ?? { amount: 0, currency: "NGN", currencyCode: "NGN" })}
                    </p>
                  </Show>
                </div>
              </div>

              <SectionHeading title="Top sellers" sub="Best-selling items for the period, by revenue" />
              <DataTable
                label="Top sellers"
                columns={ITEM_COLUMNS}
                rows={items?.items ?? []}
                rowKey={(r) => r.itemId}
                rowPadding="py-[12px]"
                mobileRow={(r) => ({ title: r.name, meta: `${r.qty} sold`, value: formatMoney(r.gross) })}
              />
            </Show>

            <Show when={!items || items.items.length === 0}>
              <div className="rounded-[12px] border border-[var(--color-border-subtle)] bg-[var(--color-page-bg)] p-[16px]">
                <p className="text-[14px] leading-[20px] text-[var(--color-text-muted)]">
                  No items sold in this period yet. Top sellers will appear here once there are paid orders.
                </p>
              </div>
            </Show>

            <SectionHeading
              title="Sales by day"
              sub="Orders and gross sales for each day in the period"
              action={
                <Link
                  to={ROUTES.OWNER.REPORTS_SALES.absPath}
                  className="shrink-0 text-[14px] font-medium leading-[20px] tracking-[-0.056px] whitespace-nowrap text-[var(--color-brand-primary)] hover:underline"
                >
                  View sales report →
                </Link>
              }
            />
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
          </>
        )}
      </ReportPage>
    </OwnerShell>
  );
}
