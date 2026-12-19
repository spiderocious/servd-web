import { useMemo, useState } from "react";
import { Show } from "meemaw";
import { useToast } from "@shared/context/toast-context";
import { OwnerShell } from "../layout/owner-shell";
import reportsMock from "../mocks/reports.json";
import {
  DataTable,
  GhostPill,
  PageHeader,
  Pagination,
  ReportPage,
  SearchField,
  SectionBar,
  SegmentedTabs,
  StatGrid,
  type Column,
} from "./parts/report-ui";

/* Sales by order — Figma 206:54200 */

const { orders } = reportsMock;
type Row = (typeof orders.rows)[number];
type Channel = "all" | "dine-in" | "counter";

const COLUMNS: Column<Row>[] = [
  { key: "order", header: "Order", width: "w-[96px]", cellClass: "text-[var(--color-brand-primary)]", render: (r) => `#${r.id}` },
  { key: "table", header: "Table", width: "w-[84px]", render: (r) => r.table },
  { key: "date", header: "Date", width: "w-[132px] max-lg:flex-1", render: (r) => r.date },
  { key: "items", header: "Items", width: "w-[64px]", align: "right", render: (r) => r.items },
  { key: "subtotal", header: "Subtotal", width: "w-[108px]", align: "right", hideOnTablet: true, render: (r) => r.subtotal },
  { key: "vat", header: "VAT", width: "w-[92px]", align: "right", hideOnTablet: true, render: (r) => r.vat },
  { key: "service", header: "Service", width: "w-[92px]", align: "right", hideOnTablet: true, render: (r) => r.service },
  { key: "total", header: "Total", width: "w-[116px]", align: "right", render: (r) => r.total },
  { key: "payment", header: "Payment", width: "flex-1 pl-[28px] max-lg:w-[140px] max-lg:flex-none", render: (r) => r.payment },
];

/**
 * @figma-screen Owner · Reports · Sales by order
 * @figma-node   206:54198
 * @figma-url    https://www.figma.com/design/dsroCp3uKgv0ksHAbiB2en/Servd?node-id=206-54198
 * @figma-mobile 2082:11964
 * @figma-verified 2026-12-18
 * @route /owner/reports/orders
 * @figma-note Per-order itemized report. Missed in sprint-004's original Reports scoping (NOTE-23
 *   addendum); no real per-order breakdown endpoint, so left on mock with an honest disclosure (FLAG-21).
 */
export function OwnerReportsOrdersScreen() {
  const { toast } = useToast();
  const [channel, setChannel] = useState<Channel>("all");
  const [query, setQuery] = useState("");
  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return orders.rows.filter(
      (r) =>
        (channel === "all" || r.channel === channel) &&
        (!q || `${r.id} ${r.table}`.toLowerCase().includes(q)),
    );
  }, [channel, query]);

  return (
    <OwnerShell pageTitle="Reports · Sales by order">
      <ReportPage withChips>
        <PageHeader
          title="Sales by order"
          description="Every paid order with its full breakdown, so you can trace any sale back to a table."
          onExport={() => toast("Report exported", "success")}
        />

        <div className="rounded-[12px] border border-[var(--color-border-subtle)] bg-[var(--color-page-bg)] p-[16px]">
          <p className="text-[14px] leading-[20px] text-[var(--color-text-muted)]">
            This page is still sample data — there's no endpoint for a per-order itemized list with
            a subtotal/VAT/service breakdown (see notice.md). Finance &rarr; Sales has the real,
            paginated sales archive (header + total per order) if you need to look up a specific
            sale; open it from there for the full line-item detail.
          </p>
        </div>

        <StatGrid stats={orders.stats} />

        <SectionBar title="Orders" sub="Newest first">
          <SegmentedTabs
            items={[
              { id: "all", label: "All" },
              { id: "dine-in", label: "Dine-in" },
              { id: "counter", label: "Counter" },
            ]}
            value={channel}
            onChange={setChannel}
          />
          <SearchField placeholder="Search order or table" value={query} onChange={setQuery} className="lg:w-[220px]" />
          <GhostPill variant="outline" onClick={() => toast("CSV downloaded", "success")}>
            Download CSV
          </GhostPill>
        </SectionBar>
        <div className="-mt-[8px] flex flex-col">
          <DataTable
            label="Orders"
            columns={COLUMNS}
            rows={rows}
            rowKey={(r) => r.id}
            rowPadding="py-[12px]"
            mobileRow={(r) => ({
              title: r.table,
              meta: `${r.date} · ${r.items} · ${r.subtotal}`,
              value: r.total,
            })}
          />
          <Show when={rows.length === 0}>
            <p className="py-[32px] text-center text-[14px] text-[var(--color-text-muted)]">
              No orders match. Try an order number like SV-2476 or a table name.
            </p>
          </Show>
          <Pagination summary={`Showing ${rows.length} of 412 orders`} showPrevious={false} />
        </div>
      </ReportPage>
    </OwnerShell>
  );
}
