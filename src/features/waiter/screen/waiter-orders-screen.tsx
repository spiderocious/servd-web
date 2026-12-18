import { useState } from "react";
import { Repeat, Show } from "meemaw";
import { cn } from "@shared/utils/cn";
import { useToast } from "@shared/context/toast-context";
import { MaskIcon } from "@features/owner/layout/owner-nav";
import { checkUrl, chevronRightUrl } from "@ui/assets/waiter";
import { WaiterShell } from "../layout/waiter-shell";
import {
  KITCHEN_ORDERS,
  READY_ORDERS,
  SERVED_ORDERS,
  type KitchenOrder,
  type ReadyOrder,
} from "../mocks/waiter-mock";
import { FilterChips, PageTitle, PillButton, SectionLabel, TableTile, TodaySummary } from "./parts/waiter-ui";

/* Waiter · Orders (Figma 6006:2835 web, 6006:2666 mobile). */

type Filter = "ready" | "kitchen" | "served";

function ReadyCard({ order, onServe }: Readonly<{ order: ReadyOrder; onServe: () => void }>) {
  return (
    <article
      className={cn(
        "flex flex-col gap-[12px] rounded-[16px] bg-[var(--color-panel-bg)] p-[16px]",
        order.waiting
          ? "border-[1.5px] border-[var(--color-warning-border)]"
          : "border border-[var(--color-border-subtle)]",
      )}
    >
      <div className="flex items-start gap-[12px]">
        <TableTile label="Table" number={order.tile} tone="positive" />
        <div className="flex min-w-0 flex-1 flex-col gap-[2px]">
          <h3 className="text-[16px] font-semibold leading-[22px] text-[var(--color-text-primary)]">{order.title}</h3>
          <p
            className={cn(
              "text-[13px] leading-[18px]",
              order.waiting ? "text-[var(--color-passed-fg)]" : "text-[var(--color-text-muted)]",
            )}
          >
            {order.status}
          </p>
        </div>
      </div>
      <ul className="flex flex-col gap-[8px] rounded-[12px] bg-[var(--color-kbd-bg)] p-[12px]">
        <Repeat each={order.lines}>
          {(l) => (
            <li key={l.dish} className="flex items-start gap-[10px]">
              <span className="mt-[2px] shrink-0 rounded-[6px] bg-[var(--color-panel-bg)] px-[6px] py-[2px] text-[12px] font-semibold leading-[16px] text-[var(--color-text-primary)]">
                {l.qty}×
              </span>
              <span className="flex min-w-0 flex-col">
                <span className="text-[14px] font-medium leading-[20px] text-[var(--color-text-primary)]">{l.dish}</span>
                <span className="text-[12px] leading-[16px] text-[var(--color-text-muted)]">{l.mod}</span>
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
  onOpen,
  label,
}: Readonly<{ rows: KitchenOrder[]; onOpen: (r: KitchenOrder) => void; label: string }>) {
  return (
    <ul
      aria-label={label}
      className="overflow-hidden rounded-[16px] border border-[var(--color-border-subtle)] bg-[var(--color-panel-bg)]"
    >
      <Repeat each={rows}>
        {(r) => (
          <li key={r.id} className="border-b border-[var(--color-border-subtle)] last:border-b-0">
            <button
              type="button"
              onClick={() => onOpen(r)}
              className="flex min-h-[64px] w-full items-center gap-[12px] py-[10px] pl-[16px] pr-[12px] text-left transition-colors hover:bg-[var(--color-page-bg)]"
            >
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="truncate text-[15px] font-medium leading-[20px] text-[var(--color-text-primary)]">
                  {r.title}
                </span>
                <span className="truncate text-[13px] leading-[18px] text-[var(--color-text-muted)]">{r.meta}</span>
              </span>
              <span
                className={cn(
                  "shrink-0 text-[14px] font-medium leading-[20px]",
                  r.late ? "text-[var(--color-text-danger)]" : "text-[var(--color-text-primary)]",
                )}
              >
                {r.eta}
              </span>
              <MaskIcon src={chevronRightUrl} size={18} className="text-[var(--color-text-muted)]" />
            </button>
          </li>
        )}
      </Repeat>
    </ul>
  );
}

export function WaiterOrdersScreen() {
  const { toast } = useToast();
  const [filter, setFilter] = useState<Filter>("ready");
  const [ready, setReady] = useState(READY_ORDERS);
  const [served, setServed] = useState<KitchenOrder[]>(SERVED_ORDERS);
  const servedCount = 11 + served.length - SERVED_ORDERS.length;

  function serve(o: ReadyOrder) {
    setReady((prev) => prev.filter((x) => x.id !== o.id));
    setServed((prev) => [
      { id: `s-${o.id}`, title: o.title, meta: o.lines.map((l) => `${l.dish} ×${l.qty}`).join(" · "), eta: "just now" },
      ...prev,
    ]);
    toast(`${o.title.split(" · ")[0]} marked as served`, "success");
  }
  const openRow = (r: KitchenOrder) => toast(`${r.title} · ${r.meta}`, "info");

  const shift = (
    <section className="flex flex-col gap-[12px]">
      <SectionLabel>Your shift today</SectionLabel>
      <TodaySummary
        stats={[
          { value: "14", label: "answered today" },
          { value: "1m 08s", label: "avg response" },
          { value: "0", label: "missed" },
        ]}
      />
    </section>
  );

  return (
    <WaiterShell>
      <div className="flex flex-col gap-[16px] md:gap-[24px]">
        <PageTitle
          title="Orders"
          subtitle="Your tables · Main hall & Terrace"
          trailing={
            <FilterChips
              label="Filter orders"
              value={filter}
              onChange={setFilter}
              className="flex-nowrap max-md:-mx-[16px] max-md:w-[calc(100%+32px)] max-md:overflow-x-auto max-md:px-[16px] max-md:[scrollbar-width:none]"
              items={[
                { value: "ready", label: "Ready to serve", count: ready.length },
                { value: "kitchen", label: "In kitchen", count: KITCHEN_ORDERS.length },
                { value: "served", label: "Served", count: servedCount },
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
                  <Repeat each={ready}>{(o) => <ReadyCard key={o.id} order={o} onServe={() => serve(o)} />}</Repeat>
                </div>
              </Show>
            </Show>
            <Show when={filter === "kitchen"}>
              <SectionLabel>In the kitchen</SectionLabel>
              <OrderList rows={KITCHEN_ORDERS} onOpen={openRow} label="In the kitchen" />
            </Show>
            <Show when={filter === "served"}>
              <SectionLabel>Served</SectionLabel>
              <OrderList rows={served} onOpen={openRow} label="Served" />
            </Show>
          </div>

          <aside className="flex flex-col gap-[16px] lg:w-[360px] lg:shrink-0">
            <Show when={filter === "ready"}>
              <section className="flex flex-col gap-[12px]">
                <SectionLabel>In the kitchen</SectionLabel>
                <OrderList rows={KITCHEN_ORDERS} onOpen={openRow} label="In the kitchen" />
              </section>
            </Show>
            {shift}
          </aside>
        </div>
      </div>
    </WaiterShell>
  );
}
