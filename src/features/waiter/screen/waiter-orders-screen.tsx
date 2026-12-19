import { useCallback, useEffect, useState } from "react";
import { Repeat, Show } from "meemaw";
import { cn } from "@shared/utils/cn";
import { useAuth } from "@shared/context/auth-context";
import { useToast } from "@shared/context/toast-context";
import { apiClient } from "@shared/services/api-client";
import { EP } from "@shared/constants/endpoints";
import { sseClient } from "@shared/services/sse-client";
import { ApiError } from "@shared/types/api-error";
import { resolveError } from "@shared/api/codes";
import { formatMoney } from "@shared/utils/money";
import { MaskIcon } from "@features/owner/layout/owner-nav";
import { checkUrl, chevronRightUrl } from "@ui/assets/waiter";
import { WaiterShell } from "../layout/waiter-shell";
import type { OrderView } from "../types/orders";
import { FilterChips, PageTitle, PillButton, SectionLabel, TableTile, TodaySummary } from "./parts/waiter-ui";

/* Waiter · Orders (Figma 6006:2835 web, 6006:2666 mobile). */

const POLL_MS = 10_000;

type Filter = "ready" | "kitchen" | "served";

function minsAgo(iso: string, nowMs: number) {
  return Math.max(0, Math.floor((nowMs - new Date(iso).getTime()) / 60_000));
}

function lineSummary(order: OrderView) {
  return order.lines.map((l) => `${l.itemName} ×${l.qty}`).join(" · ");
}

function ReadyCard({ order, nowMs, onServe }: Readonly<{ order: OrderView; nowMs: number; onServe: () => void }>) {
  const waiting = order.readyAt ? minsAgo(order.readyAt, nowMs) >= 3 : false;
  const label = order.tableId ? order.tableId.slice(0, 4) : "—";
  return (
    <article
      className={cn(
        "flex flex-col gap-[12px] rounded-[16px] bg-[var(--color-panel-bg)] p-[16px]",
        waiting ? "border-[1.5px] border-[var(--color-warning-border)]" : "border border-[var(--color-border-subtle)]",
      )}
    >
      <div className="flex items-start gap-[12px]">
        <TableTile label="Table" number={label} tone="positive" />
        <div className="flex min-w-0 flex-1 flex-col gap-[2px]">
          <h3 className="text-[16px] font-semibold leading-[22px] text-[var(--color-text-primary)]">
            Order {order.ref}
          </h3>
          <p
            className={cn(
              "text-[13px] leading-[18px]",
              waiting ? "text-[var(--color-passed-fg)]" : "text-[var(--color-text-muted)]",
            )}
          >
            {order.readyAt ? `Ready ${minsAgo(order.readyAt, nowMs)}m ago` : "Ready now"}
          </p>
        </div>
      </div>
      <ul className="flex flex-col gap-[8px] rounded-[12px] bg-[var(--color-kbd-bg)] p-[12px]">
        <Repeat each={order.lines}>
          {(l) => (
            <li key={l.id} className="flex items-start gap-[10px]">
              <span className="mt-[2px] shrink-0 rounded-[6px] bg-[var(--color-panel-bg)] px-[6px] py-[2px] text-[12px] font-semibold leading-[16px] text-[var(--color-text-primary)]">
                {l.qty}×
              </span>
              <span className="flex min-w-0 flex-col">
                <span className="text-[14px] font-medium leading-[20px] text-[var(--color-text-primary)]">
                  {l.itemName}
                </span>
                <Show when={!!l.variationLabel}>
                  <span className="text-[12px] leading-[16px] text-[var(--color-text-muted)]">{l.variationLabel}</span>
                </Show>
              </span>
            </li>
          )}
        </Repeat>
      </ul>
      <PillButton tone="brand" icon={checkUrl} className="w-full py-[14px]" onClick={onServe}>
        Mark as served
      </PillButton>
    </article>
  );
}

function OrderList({
  rows,
  nowMs,
  onOpen,
  label,
}: Readonly<{ rows: OrderView[]; nowMs: number; onOpen: (r: OrderView) => void; label: string }>) {
  return (
    <ul
      aria-label={label}
      className="overflow-hidden rounded-[16px] border border-[var(--color-border-subtle)] bg-[var(--color-panel-bg)]"
    >
      <Show
        when={rows.length > 0}
        fallback={
          <li className="px-[16px] py-[24px] text-center text-[14px] leading-[20px] text-[var(--color-text-muted)]">
            Nothing here right now.
          </li>
        }
      >
        <Repeat each={rows}>
          {(r) => {
            const mins = r.status === "served" ? (r.servedAt ? minsAgo(r.servedAt, nowMs) : 0) : minsAgo(r.placedAt, nowMs);
            const late = r.status !== "served" && r.startedAt && minsAgo(r.startedAt, nowMs) > r.prepTargetMinutes;
            return (
              <li key={r.id} className="border-b border-[var(--color-border-subtle)] last:border-b-0">
                <button
                  type="button"
                  onClick={() => onOpen(r)}
                  className="flex min-h-[64px] w-full items-center gap-[12px] py-[10px] pl-[16px] pr-[12px] text-left transition-colors hover:bg-[var(--color-page-bg)]"
                >
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="truncate text-[15px] font-medium leading-[20px] text-[var(--color-text-primary)]">
                      Order {r.ref}
                    </span>
                    <span className="truncate text-[13px] leading-[18px] text-[var(--color-text-muted)]">
                      {lineSummary(r)}
                    </span>
                  </span>
                  <span
                    className={cn(
                      "shrink-0 text-[14px] font-medium leading-[20px]",
                      late ? "text-[var(--color-text-danger)]" : "text-[var(--color-text-primary)]",
                    )}
                  >
                    {r.status === "served" ? `${mins}m ago` : `${mins}m`}
                  </span>
                  <MaskIcon src={chevronRightUrl} size={18} className="text-[var(--color-text-muted)]" />
                </button>
              </li>
            );
          }}
        </Repeat>
      </Show>
    </ul>
  );
}

/**
 * @figma-screen Waiter · Orders
 * @figma-node   2106:257
 * @figma-url    https://www.figma.com/design/dsroCp3uKgv0ksHAbiB2en/Servd?node-id=2106-257
 * @figma-mobile 2106:257
 * @figma-tablet 2116:1097
 * @figma-verified 2026-12-18
 * @route /waiter/orders
 * @figma-note Waiter orders list. Figma page "Waiter & Kitchen" → "Waiter app · All flows"
 *   (2245:1553). Waiter app still on mock (NOTE-25).
 */
export function WaiterOrdersScreen() {
  const { user } = useAuth();
  const { toast } = useToast();
  const branchId = user?.homeBranchId ?? null;
  const [filter, setFilter] = useState<Filter>("ready");
  const [orders, setOrders] = useState<OrderView[]>([]);
  const [nowMs, setNowMs] = useState(() => Date.now());

  const load = useCallback(async () => {
    if (!branchId) return;
    try {
      const rows = await apiClient.get<OrderView[]>(EP.STAFF_BRANCH_ORDERS(branchId));
      setOrders(rows ?? []);
    } catch (err) {
      toast(err instanceof ApiError ? resolveError(err).message : "Could not load orders.", "error");
    }
  }, [branchId, toast]);

  useEffect(() => {
    load();
    const id = window.setInterval(load, POLL_MS);
    return () => window.clearInterval(id);
  }, [load]);

  useEffect(() => {
    let debounce: number | undefined;
    const onEvent = () => {
      window.clearTimeout(debounce);
      debounce = window.setTimeout(load, 150);
    };
    const unsubs = [
      sseClient.subscribe("order.order.created", onEvent),
      sseClient.subscribe("order.order.status_changed", onEvent),
    ];
    return () => {
      window.clearTimeout(debounce);
      unsubs.forEach((u) => u());
    };
  }, [load]);

  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 15_000);
    return () => window.clearInterval(id);
  }, []);

  const ready = orders.filter((o) => o.status === "ready");
  const kitchen = orders.filter((o) => o.status === "incoming" || o.status === "preparing");
  const served = orders.filter((o) => o.status === "served");

  async function serve(o: OrderView) {
    try {
      await apiClient.post(EP.STAFF_ORDER_SERVE(o.id), {});
      toast(`Order ${o.ref} marked as served`, "success");
      await load();
    } catch (err) {
      toast(err instanceof ApiError ? resolveError(err).message : "Could not mark as served.", "error");
    }
  }
  const openRow = (r: OrderView) => toast(`Order ${r.ref} · ${formatMoney(r.total)}`, "info");

  const servedThisShift = served.length;
  const lateCount = kitchen.filter(
    (o) => o.status === "preparing" && o.startedAt && minsAgo(o.startedAt, nowMs) > o.prepTargetMinutes,
  ).length;
  // "Answered today"/"avg response" belong to the Calls board (task #89) — this screen has no
  // calls data. Kept the "Your shift today" card (per the never-drop rule) with real Orders-scoped
  // numbers instead: served count and a late-right-now count, both from the same OrderView[] this
  // screen already loads.
  const shift = (
    <section className="flex flex-col gap-[12px]">
      <SectionLabel>Your shift today</SectionLabel>
      <TodaySummary
        stats={[
          { value: String(servedThisShift), label: "served today" },
          { value: String(kitchen.length), label: "in kitchen" },
          { value: String(lateCount), label: "running late" },
        ]}
      />
    </section>
  );

  return (
    <WaiterShell>
      <div className="flex flex-col gap-[16px] md:gap-[24px]">
        <PageTitle
          title="Orders"
          trailing={
            <FilterChips
              label="Filter orders"
              value={filter}
              onChange={setFilter}
              className="flex-nowrap max-md:-mx-[16px] max-md:w-[calc(100%+32px)] max-md:overflow-x-auto max-md:px-[16px] max-md:[scrollbar-width:none]"
              items={[
                { value: "ready", label: "Ready to serve", count: ready.length },
                { value: "kitchen", label: "In kitchen", count: kitchen.length },
                { value: "served", label: "Served", count: served.length },
              ]}
            />
          }
        />

        <div className="flex flex-col gap-[24px] lg:flex-row lg:items-start">
          <div className="@container/ready flex min-w-0 flex-1 flex-col gap-[12px]">
            <Show when={filter === "ready"}>
              <SectionLabel>Ready to serve</SectionLabel>
              <Show
                when={ready.length > 0}
                fallback={
                  <p className="rounded-[16px] border border-dashed border-[var(--color-border-subtle)] px-[16px] py-[24px] text-center text-[14px] leading-[20px] text-[var(--color-text-muted)]">
                    Nothing at the pass. You’ll get a buzz when food is ready.
                  </p>
                }
              >
                <div className="grid gap-[16px] @[560px]/ready:grid-cols-2 @[560px]/ready:items-start">
                  <Repeat each={ready}>
                    {(o) => <ReadyCard key={o.id} order={o} nowMs={nowMs} onServe={() => serve(o)} />}
                  </Repeat>
                </div>
              </Show>
            </Show>
            <Show when={filter === "kitchen"}>
              <SectionLabel>In the kitchen</SectionLabel>
              <OrderList rows={kitchen} nowMs={nowMs} onOpen={openRow} label="In the kitchen" />
            </Show>
            <Show when={filter === "served"}>
              <SectionLabel>Served</SectionLabel>
              <OrderList rows={served} nowMs={nowMs} onOpen={openRow} label="Served" />
            </Show>
          </div>

          <aside className="flex flex-col gap-[16px] lg:w-[360px] lg:shrink-0">
            <Show when={filter === "ready"}>
              <section className="flex flex-col gap-[12px]">
                <SectionLabel>In the kitchen</SectionLabel>
                <OrderList rows={kitchen} nowMs={nowMs} onOpen={openRow} label="In the kitchen" />
              </section>
            </Show>
            {shift}
          </aside>
        </div>
      </div>
    </WaiterShell>
  );
}
