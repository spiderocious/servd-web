import { useCallback, useEffect, useMemo, useState } from "react";
import { NavLink } from "react-router-dom";
import { Show } from "meemaw";
import { useToast } from "@shared/context/toast-context";
import { cn } from "@shared/utils/cn";
import { apiClient } from "@shared/services/api-client";
import { EP } from "@shared/constants/endpoints";
import { ApiError } from "@shared/types/api-error";
import { resolveError } from "@shared/api/codes";
import { formatMoney } from "@shared/utils/money";
import { ROUTES } from "@shared/constants/routes";
import { OwnerShell } from "../layout/owner-shell";
import type { ArchiveOrderView, ArchiveView, OrderView, PaymentSlice, PaymentState, PaymentView, ReportSummary } from "../types/finance";
import type { OwnerTable } from "../types/tables";
import {
  ActivityList,
  DataTable,
  DetailLines,
  Dot,
  Drawer,
  GhostPill,
  PageHeader,
  ReportPage,
  SearchField,
  SectionHeading,
  SegmentedTabs,
  StatGrid,
  StatusPill,
  ToolsRow,
  downloadIconUrl,
  type Column,
  type PillTone,
  type Stat,
} from "./parts/report-ui";

const FINANCE_TABS = [
  { id: "sales", label: "Sales", path: ROUTES.OWNER.PAYOUTS.absPath, end: true },
  { id: "requests", label: "Payout requests", path: ROUTES.OWNER.PAYOUT_REQUESTS.absPath, end: false },
  { id: "accounts", label: "Payout accounts", path: ROUTES.OWNER.PAYOUT_ACCOUNTS.absPath, end: true },
];

export function FinanceTabBar() {
  return (
    <div className="flex gap-0 px-[16px] border-b border-[var(--color-border-subtle)] shrink-0 md:px-[32px] lg:px-[48px] xl:px-[96px]">
      {FINANCE_TABS.map((tab) => (
        <NavLink key={tab.id} to={tab.path} end={tab.end}>
          {({ isActive }) => (
            <span
              className={cn(
                "flex items-center px-[16px] py-[16px] text-[14px] font-medium border-b-2 transition-colors block whitespace-nowrap",
                isActive
                  ? "border-[var(--color-brand-primary)] text-[var(--color-brand-primary)]"
                  : "border-transparent text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)]",
              )}
            >
              {tab.label}
            </span>
          )}
        </NavLink>
      ))}
    </div>
  );
}

/* Finance — Figma 205:50736; sale receipt drawer — Figma 205:51957 */

type SalesTab = "all" | "paid" | "refunded";

const METHOD_COLOR: Record<string, string> = {
  card: "var(--color-brand-primary)",
  transfer: "var(--color-method-transfer)",
  ussd: "var(--color-method-ussd)",
  cash: "var(--color-border-subtle)",
};

const METHOD_LABEL: Record<string, string> = {
  card: "Card",
  transfer: "Bank transfer",
  ussd: "USSD",
  cash: "Cash at table",
};

const STATUS: Record<string, { tone: PillTone; label: string }> = {
  paid: { tone: "paid", label: "Paid" },
  refunded: { tone: "refunded", label: "Refunded" },
  partial: { tone: "neutral", label: "Partly refunded" },
  unpaid: { tone: "neutral", label: "Unpaid" },
};

function saleStatus(o: { paymentState: PaymentState }) {
  return STATUS[o.paymentState] ?? STATUS.unpaid;
}

function dateLabel(iso: string) {
  return new Date(iso).toLocaleDateString("en-NG", { day: "numeric", month: "short", year: "numeric" });
}

function timeLabel(iso: string) {
  return new Date(iso).toLocaleTimeString("en-NG", { hour: "numeric", minute: "2-digit" });
}

/** FLAG-17: the owner archive row is header+total only (no line items or payment method inline —
 * see `ArchiveOrderView`), so this is a thinner column set than the old branch-board-backed table
 * had. Drilling into a row (`SaleDrawer`) fetches the full `OrderView` for that detail. */
function buildColumns(tableLabels: Map<string, string>): Column<ArchiveOrderView>[] {
  const tableLabel = (id: string | null) => (id ? (tableLabels.get(id) ?? "—") : "—");
  return [
  { key: "date", header: "Date", width: "w-[140px]", render: (s) => dateLabel(s.placedAt) },
  {
    key: "order",
    header: "Order",
    width: "w-[104px]",
    cellClass: "text-[var(--color-brand-primary)]",
    render: (s) => `#${s.ref}`,
  },
  { key: "table", header: "Table", width: "w-[112px]", render: (s) => tableLabel(s.tableId) },
  {
    key: "total",
    header: "Total",
    width: "w-[110px] flex-1",
    align: "right",
    cellClass: (s) =>
      cn("text-[15px] tracking-[-0.06px]", s.paymentState === "refunded" && "text-[var(--color-text-muted)]"),
    render: (s) => formatMoney(s.total),
  },
  {
    key: "status",
    header: "Status",
    width: "w-[130px] pl-[12px]",
    render: (s) => <StatusPill tone={saleStatus(s).tone} label={saleStatus(s).label} />,
  },
  ];
}

function HowGuestsPaid({ methods }: Readonly<{ methods: PaymentSlice[] }>) {
  const totalAmount = methods.reduce((sum, m) => sum + Number(m.amount.amount), 0);
  if (methods.length === 0) {
    return (
      <section className="flex flex-col gap-[16px] rounded-[12px] border border-[var(--color-border-subtle)] bg-[var(--color-panel-bg)] p-[16px] md:p-[20px]">
        <h2 className="text-[16px] font-medium leading-[24px] tracking-[-0.16px] text-[var(--color-text-primary)]">
          How guests paid
        </h2>
        <p className="text-[13px] leading-[18px] text-[var(--color-text-muted)]">
          No payments in this window yet.
        </p>
      </section>
    );
  }
  return (
    <section className="flex flex-col gap-[16px] rounded-[12px] border border-[var(--color-border-subtle)] bg-[var(--color-panel-bg)] p-[16px] md:p-[20px]">
      <h2 className="text-[16px] font-medium leading-[24px] tracking-[-0.16px] text-[var(--color-text-primary)]">
        How guests paid
      </h2>
      <div className="flex h-[10px] gap-[3px]" aria-hidden="true">
        {methods.map((m) => (
          <span
            key={m.method}
            className="flex-1 rounded-[3px]"
            style={{ background: METHOD_COLOR[m.method] ?? "var(--color-border-subtle)" }}
          />
        ))}
      </div>
      <ul className="flex flex-col">
        {methods.map((m, i) => {
          const share = totalAmount > 0 ? Math.round((Number(m.amount.amount) / totalAmount) * 100) : 0;
          return (
            <li
              key={m.method}
              className={cn(
                "flex items-center gap-[10px] py-[10px]",
                i > 0 && "border-t border-[var(--color-border-subtle)]",
              )}
            >
              <Dot color={METHOD_COLOR[m.method] ?? "var(--color-border-subtle)"} />
              <span className="flex-1 text-[14px] leading-[20px] tracking-[-0.056px] text-[var(--color-text-primary)]">
                {METHOD_LABEL[m.method] ?? m.method}
              </span>
              <span className="text-[13px] leading-[18px] text-[var(--color-text-muted)]">{share}%</span>
              <span className="w-[96px] text-right text-[14px] leading-[20px] tracking-[-0.056px] text-[var(--color-text-primary)]">
                {formatMoney(m.amount)}
              </span>
            </li>
          );
        })}
      </ul>
      <p className="rounded-[8px] bg-[var(--color-page-bg)] px-[12px] py-[10px] text-[13px] leading-[18px] text-[var(--color-text-muted)]">
        VAT collected is held for you to file with FIRS. Download the VAT report from Export.
      </p>
    </section>
  );
}

function TotalsLine({
  label,
  value,
  strong,
  danger,
}: Readonly<{ label: string; value: string; strong?: boolean; danger?: boolean }>) {
  return (
    <div
      className={cn(
        "flex items-center justify-between gap-[16px] tracking-[-0.056px]",
        strong
          ? "border-t border-[var(--color-border-subtle)] py-[9px] text-[15px] leading-[20px] text-[var(--color-text-primary)]"
          : "py-[5px] text-[14px] leading-[20px] text-[var(--color-text-muted)]",
      )}
    >
      <span>{label}</span>
      <span
        className={cn(
          danger ? "text-[var(--color-text-danger)]" : strong ? "" : "text-[var(--color-text-primary)]",
        )}
      >
        {value}
      </span>
    </div>
  );
}

function SaleDrawer({
  sale,
  loading,
  tableLabels,
  onClose,
  onRefunded,
}: Readonly<{
  sale: OrderView | null;
  /** True while the full order detail is still being fetched (FLAG-17: the archive row that
   * opened this drawer is header+total only, so the drawer's own detail is a separate fetch). */
  loading: boolean;
  tableLabels: Map<string, string>;
  onClose: () => void;
  onRefunded: (orderId: string) => void;
}>) {
  const { toast } = useToast();
  const [payments, setPayments] = useState<PaymentView[]>([]);
  const [loadingPayments, setLoadingPayments] = useState(false);
  const [refunding, setRefunding] = useState(false);
  const st = sale ? saleStatus(sale) : null;

  useEffect(() => {
    if (!sale) {
      setPayments([]);
      return;
    }
    setLoadingPayments(true);
    apiClient
      .get<PaymentView[]>(EP.STAFF_ORDER_PAYMENTS(sale.id))
      .then((res) => setPayments(res ?? []))
      .catch((err) => {
        toast(err instanceof ApiError ? resolveError(err).message : "Could not load payments for this sale.", "error");
      })
      .finally(() => setLoadingPayments(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sale?.id]);

  const refundablePayment = payments.find((p) => p.status === "successful");
  const refundedTotal = payments
    .filter((p) => p.status === "refunded" || p.status === "partial")
    .reduce((sum, p) => sum + Number(p.amount.amount), 0);
  const paidTotal = payments
    .filter((p) => p.status === "successful" || p.status === "refunded" || p.status === "partial")
    .reduce((sum, p) => sum + Number(p.amount.amount), 0);

  async function handleRefund() {
    if (!refundablePayment || !sale) return;
    setRefunding(true);
    try {
      await apiClient.post(
        EP.STAFF_PAYMENT_REFUND,
        { paymentId: refundablePayment.id, amountMinor: null },
        { idempotencyKey: crypto.randomUUID() },
      );
      toast("Refund issued", "success");
      onRefunded(sale.id);
      const res = await apiClient.get<PaymentView[]>(EP.STAFF_ORDER_PAYMENTS(sale.id));
      setPayments(res ?? []);
    } catch (err) {
      toast(err instanceof ApiError ? resolveError(err).message : "Could not issue the refund.", "error");
    } finally {
      setRefunding(false);
    }
  }

  const events = sale
    ? [
        { label: "Order placed", time: timeLabel(sale.placedAt) },
        ...(sale.startedAt ? [{ label: "Preparation started", time: timeLabel(sale.startedAt) }] : []),
        ...(sale.readyAt ? [{ label: "Marked ready", time: timeLabel(sale.readyAt) }] : []),
        ...(sale.servedAt ? [{ label: "Served", time: timeLabel(sale.servedAt) }] : []),
        ...(sale.voidedAt ? [{ label: "Voided", time: timeLabel(sale.voidedAt) }] : []),
        ...payments
          .filter((p) => p.paidAt)
          .map((p) => ({ label: `Paid via ${METHOD_LABEL[p.method] ?? p.method}`, time: timeLabel(p.paidAt!) })),
      ]
    : [];

  return (
    <Drawer
      open={loading || !!sale}
      onClose={onClose}
      title={sale ? `Sale #${sale.ref}` : ""}
      headerExtra={st ? <StatusPill tone={st.tone} label={st.label} /> : null}
      footer={
        <>
          <GhostPill
            variant="outline"
            onClick={handleRefund}
            className={!refundablePayment || refunding ? "pointer-events-none opacity-40" : undefined}
          >
            {refunding ? "Refunding…" : "Refund"}
          </GhostPill>
          <GhostPill
            variant="outline"
            icon={downloadIconUrl}
            onClick={() => toast("Receipt download isn't wired up yet", "info")}
          >
            Download receipt
          </GhostPill>
        </>
      }
    >
      <Show when={loading && !sale}>
        <p className="py-[32px] text-center text-[14px] text-[var(--color-text-muted)]">Loading sale…</p>
      </Show>
      <Show when={!!sale}>
        {sale && (
          <>
            <div className="flex flex-col gap-[2px]">
              <p className="text-[13px] leading-[18px] text-[var(--color-text-muted)]">Net received</p>
              <p className="text-[30px] font-medium leading-[38px] tracking-[-0.6px] text-[var(--color-text-primary)]">
                {formatMoney({
                  amount: paidTotal - refundedTotal,
                  currency: sale.total.currency,
                  currencyCode: sale.total.currencyCode,
                })}
              </p>
              <p className="text-[13px] leading-[18px] text-[var(--color-text-muted)]">
                {paidTotal === 0
                  ? "Not paid yet"
                  : refundedTotal > 0
                    ? `${formatMoney({ amount: paidTotal, currency: sale.total.currency, currencyCode: sale.total.currencyCode })} paid · ${formatMoney({ amount: refundedTotal, currency: sale.total.currency, currencyCode: sale.total.currencyCode })} refunded`
                    : `${formatMoney({ amount: paidTotal, currency: sale.total.currency, currencyCode: sale.total.currencyCode })} paid · nothing refunded`}
              </p>
            </div>

            <DetailLines
              lines={[
                ["Date", dateLabel(sale.placedAt)],
                ["Table", sale.tableId ? (tableLabels.get(sale.tableId) ?? "—") : "—"],
                ["Paid with", METHOD_LABEL[sale.paymentMode] ?? sale.paymentMode],
                ["Payment reference", refundablePayment?.ref ?? payments[0]?.ref ?? "—"],
              ]}
            />

            <div className="flex flex-col">
              <h3 className="pb-[4px] text-[14px] font-medium leading-[20px] tracking-[-0.056px] text-[var(--color-text-primary)]">
                Items
              </h3>
              <ul className="flex flex-col">
                {sale.lines.map((l) => (
                  <li
                    key={l.id}
                    className="flex items-start gap-[10px] border-b border-[var(--color-border-subtle)] py-[10px]"
                  >
                    <span className="shrink-0 rounded-[5px] bg-[var(--color-kbd-bg)] px-[6px] py-[1px] text-[13px] leading-[18px] text-[var(--color-text-primary)]">
                      {l.qty}×
                    </span>
                    <span className="flex min-w-0 flex-1 flex-col">
                      <span className="text-[14px] leading-[20px] tracking-[-0.056px] text-[var(--color-text-primary)]">
                        {l.itemName}
                      </span>
                      <Show when={!!l.variationLabel}>
                        <span className="text-[13px] leading-[18px] text-[var(--color-text-muted)]">
                          {l.variationLabel}
                        </span>
                      </Show>
                    </span>
                    <span className="shrink-0 text-[14px] leading-[20px] tracking-[-0.056px] text-[var(--color-text-primary)]">
                      {formatMoney(l.lineTotal)}
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="flex flex-col">
              <TotalsLine label="Subtotal" value={formatMoney(sale.subtotal)} />
              <TotalsLine label="VAT" value={formatMoney(sale.taxTotal)} />
              <TotalsLine label="Service charge" value={formatMoney(sale.serviceCharge)} />
              <TotalsLine label="Order total" value={formatMoney(sale.total)} strong />
              <Show when={refundedTotal > 0}>
                <TotalsLine
                  label="Refunded"
                  value={`−${formatMoney({ amount: refundedTotal, currency: sale.total.currency, currencyCode: sale.total.currencyCode })}`}
                  danger
                />
                <TotalsLine
                  label="Net received"
                  value={formatMoney({
                    amount: paidTotal - refundedTotal,
                    currency: sale.total.currency,
                    currencyCode: sale.total.currencyCode,
                  })}
                  strong
                />
              </Show>
            </div>

            <Show when={!loadingPayments}>
              <ActivityList events={events.map((e) => ({ ...e, color: "var(--color-brand-primary)" }))} />
            </Show>
          </>
        )}
      </Show>
    </Drawer>
  );
}

/**
 * @figma-screen Owner · Finance · Sales (overview)
 * @figma-node   205:50734
 * @figma-url    https://www.figma.com/design/dsroCp3uKgv0ksHAbiB2en/Servd?node-id=205-50734
 * @figma-mobile 2061:8514
 * @figma-tablet 2061:8831
 * @figma-verified 2026-12-18
 * @route /owner/payouts  (the Sales tab of the Finance area)
 * @figma-note Finance · Overview (205:50734); sale-details drawer 205:51580. This file also exports
 *   the shared FinanceTabBar (Sales / Payout requests / Payout accounts) — the two Payout tabs are
 *   NET-NEW screens with no Figma node (NOTE-16), see owner-payout-*-screen.tsx. Wired real incl.
 *   /owner/orders archive + cash/refund (NOTE-16/36).
 */
export function OwnerFinanceScreen() {
  const { toast } = useToast();
  const [tab, setTab] = useState<SalesTab>("all");
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [selectedOrder, setSelectedOrder] = useState<OrderView | null>(null);
  const [loadingSale, setLoadingSale] = useState(false);
  const [orders, setOrders] = useState<ArchiveOrderView[]>([]);
  const [nextCursor, setNextCursor] = useState("");
  const [loadingMore, setLoadingMore] = useState(false);
  const [summary, setSummary] = useState<ReportSummary | null>(null);
  const [methods, setMethods] = useState<PaymentSlice[]>([]);
  const [tableLabels, setTableLabels] = useState<Map<string, string>>(new Map());
  const [loading, setLoading] = useState(true);

  // FLAG-17: the owner sales archive is cross-branch (no branchId filter) and cursor-paginated —
  // replaces the old 200-row, single-branch STAFF_BRANCH_ORDERS board this screen used before.
  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [archiveRes, summaryRes, methodsRes, tablesRes] = await Promise.all([
        apiClient.get<ArchiveView>(EP.OWNER_ORDERS),
        apiClient.get<ReportSummary>(EP.OWNER_REPORTS_SUMMARY),
        apiClient.get<PaymentSlice[]>(EP.OWNER_REPORTS_PAYMENTS),
        apiClient.get<OwnerTable[]>(EP.OWNER_TABLES),
      ]);
      setOrders(archiveRes?.orders ?? []);
      setNextCursor(archiveRes?.nextCursor ?? "");
      setSummary(summaryRes ?? null);
      setMethods(methodsRes ?? []);
      setTableLabels(new Map((tablesRes ?? []).map((t) => [t.id, t.label])));
    } catch (err) {
      toast(err instanceof ApiError ? resolveError(err).message : "Could not load finance data.", "error");
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  async function loadMore() {
    if (!nextCursor || loadingMore) return;
    setLoadingMore(true);
    try {
      const res = await apiClient.get<ArchiveView>(`${EP.OWNER_ORDERS}?cursor=${encodeURIComponent(nextCursor)}`);
      setOrders((prev) => [...prev, ...(res?.orders ?? [])]);
      setNextCursor(res?.nextCursor ?? "");
    } catch (err) {
      toast(err instanceof ApiError ? resolveError(err).message : "Could not load more sales.", "error");
    } finally {
      setLoadingMore(false);
    }
  }

  // The archive row is header+total only — fetch the full order (with lines) for the drawer.
  useEffect(() => {
    if (!selectedId) {
      setSelectedOrder(null);
      return;
    }
    let cancelled = false;
    setLoadingSale(true);
    apiClient
      .get<OrderView>(EP.STAFF_ORDER(selectedId))
      .then((res) => {
        if (!cancelled) setSelectedOrder(res ?? null);
      })
      .catch((err) => {
        if (!cancelled) toast(err instanceof ApiError ? resolveError(err).message : "Could not load this sale.", "error");
      })
      .finally(() => {
        if (!cancelled) setLoadingSale(false);
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedId]);

  const stats: Stat[] = summary
    ? [
        { title: "Total sales", value: formatMoney(summary.paidGross), sub: "What guests paid, incl. VAT and service" },
        { title: "Gross sales", value: formatMoney(summary.gross), sub: "Menu prices, before discounts and refunds" },
        { title: "No. of sales", value: String(summary.paidOrders), sub: "Paid orders" },
        { title: "Taxes collected", value: formatMoney(summary.tax), sub: "VAT on net sales" },
      ]
    : [];

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return orders.filter((o) => {
      if (tab === "paid" && o.paymentState !== "paid") return false;
      if (tab === "refunded" && o.paymentState !== "refunded" && o.paymentState !== "partial") return false;
      if (!q) return true;
      const label = o.tableId ? (tableLabels.get(o.tableId) ?? "") : "";
      return o.ref.toLowerCase().includes(q) || label.toLowerCase().includes(q);
    });
  }, [orders, tab, query, tableLabels]);

  const tabCounts = useMemo(
    () => ({
      all: orders.length,
      paid: orders.filter((o) => o.paymentState === "paid").length,
      refunded: orders.filter((o) => o.paymentState === "refunded" || o.paymentState === "partial").length,
    }),
    [orders],
  );

  const close = useCallback(() => setSelectedId(null), []);
  const columns = useMemo(() => buildColumns(tableLabels), [tableLabels]);

  function handleRefunded(orderId: string) {
    setOrders((prev) => prev.map((o) => (o.id === orderId ? { ...o, paymentState: "refunded" } : o)));
    setSelectedOrder((prev) => (prev && prev.id === orderId ? { ...prev, paymentState: "refunded" } : prev));
  }

  return (
    <OwnerShell pageTitle="Finance">
      <FinanceTabBar />
      <ReportPage>
        <PageHeader
          title="Finance"
          description="Money in and taxes for this branch. Amounts include orders paid at the table and at the counter."
          onExport={() => toast("CSV export isn't wired up yet", "info")}
        />
        {loading ? (
          <p className="text-[14px] text-[var(--color-text-muted)]">Loading finance data…</p>
        ) : (
          <>
            <StatGrid stats={stats} />
            <HowGuestsPaid methods={methods} />

            <SectionHeading
              title="Sales history"
              sub="Recent orders for this branch, newest first. Select a sale to see its receipt."
            />
            <div className="flex flex-col">
              <ToolsRow>
                <SegmentedTabs
                  items={[
                    { id: "all", label: "All", count: String(tabCounts.all) },
                    { id: "paid", label: "Paid", count: String(tabCounts.paid) },
                    { id: "refunded", label: "Refunded", count: String(tabCounts.refunded) },
                  ]}
                  value={tab}
                  onChange={setTab}
                />
                <SearchField
                  placeholder="Search by order number or table"
                  value={query}
                  onChange={setQuery}
                  className="lg:flex-1"
                />
                <div className="flex gap-[8px] max-lg:[&>*]:flex-1">
                  <GhostPill onClick={() => toast("Filters are coming soon", "info")}>Filter view</GhostPill>
                  <GhostPill onClick={() => toast("CSV export isn't wired up yet", "info")}>Download CSV</GhostPill>
                </div>
              </ToolsRow>
              <div className="pt-[16px] lg:pt-[20px]">
                <DataTable
                  label="Sales history"
                  columns={columns}
                  rows={rows}
                  rowKey={(s) => s.id}
                  selectedKey={selectedId}
                  onRowClick={(s) => setSelectedId(s.id)}
                  mobileRow={(s) => ({
                    title: `#${s.ref} · ${s.tableId ? (tableLabels.get(s.tableId) ?? "—") : "—"}`,
                    meta: dateLabel(s.placedAt),
                    value: formatMoney(s.total),
                    status: <StatusPill tone={saleStatus(s).tone} label={saleStatus(s).label} />,
                  })}
                />
                <Show when={rows.length === 0}>
                  <p className="py-[32px] text-center text-[14px] text-[var(--color-text-muted)]">
                    No sales match “{query}”.
                  </p>
                </Show>
                {/* FLAG-17: the archive is cursor-paginated, not page-numbered, so this is a
                 * summary + "Load more" rather than the numbered Pagination used elsewhere. */}
                <div className="flex items-center justify-between gap-[12px] pt-[16px]">
                  <p className="text-[13px] leading-[18px] text-[var(--color-text-muted)]">
                    Showing {rows.length} of {orders.length} loaded sales
                  </p>
                  <Show when={!!nextCursor}>
                    <GhostPill
                      variant="outline"
                      onClick={loadMore}
                      className={loadingMore ? "pointer-events-none opacity-50" : undefined}
                    >
                      {loadingMore ? "Loading…" : "Load more"}
                    </GhostPill>
                  </Show>
                </div>
              </div>
            </div>
          </>
        )}
      </ReportPage>
      <SaleDrawer
        sale={selectedOrder}
        loading={loadingSale}
        tableLabels={tableLabels}
        onClose={close}
        onRefunded={handleRefunded}
      />
    </OwnerShell>
  );
}
