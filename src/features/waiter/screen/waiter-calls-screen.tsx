import { useCallback, useEffect, useMemo, useState } from "react";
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
import {
  bellServiceUrl,
  checkUrl,
  chevronRightUrl,
  clockAmberUrl,
  clockBrandUrl,
  clockRedUrl,
} from "@ui/assets/waiter";
import { WaiterShell } from "../layout/waiter-shell";
import type { OrderView } from "../types/orders";
import {
  FilterChips,
  PageTitle,
  PillButton,
  SectionLabel,
  TableTile,
  TodaySummary,
} from "./parts/waiter-ui";

/* Waiter · Calls (Figma 6006:2739 web, 6006:2581 mobile, 6006:2622 order more). Real backend:
   internal/modules/call (call.routes.go, call.types.go) — a complete waiting/accepted/done/
   cancelled lifecycle gated `table-calls`, which Waiter's seed has. Table label/area/floor-plan
   data (CallView.tableId/areaId are just ids) has no reachable name anywhere — Gap 3/9,
   flagged-kitchen.md — so this screen shows table/area ids where the mock showed designed labels,
   with an honest note rather than fabricated floor-plan positions. */

export interface CallView {
  id: string;
  branchId: string;
  tableId: string | null;
  areaId: string | null;
  status: "waiting" | "accepted" | "done" | "cancelled";
  reasonId: string | null;
  reasonLabel: string | null;
  note: string | null;
  source: "guest" | "kitchen";
  estimateSeconds: number;
  takingLonger: boolean;
  acceptedBy: string | null;
  linkedOrderId: string | null;
  responseSeconds: number | null;
  createdAt: string;
  acceptedAt: string | null;
  doneAt: string | null;
  cancelledAt: string | null;
}

type Filter = "waiting" | "mine" | "done";

const POLL_MS = 10_000;

function clock(sec: number) {
  const m = Math.floor(sec / 60);
  return `${m}:${String(Math.max(0, sec) % 60).padStart(2, "0")}`;
}

function secondsSince(iso: string, nowMs: number) {
  return Math.max(0, Math.floor((nowMs - new Date(iso).getTime()) / 1000));
}

function tableLabel(call: CallView) {
  if (call.tableId) return { label: "Table", number: call.tableId.slice(0, 4) };
  return { label: "Call", number: "—" };
}

function TimerPill({ call, sec }: Readonly<{ call: CallView; sec: number }>) {
  if (call.status === "done" || call.status === "cancelled") return null;
  const mine = call.status === "accepted";
  const late = !mine && call.takingLonger;
  const tone = mine
    ? "bg-[var(--color-badge-bg)] text-[var(--color-brand-primary)]"
    : late
      ? "bg-[var(--color-negative-bg)] text-[var(--color-w-negative-fg)]"
      : "bg-[var(--color-warning-bg)] text-[var(--color-passed-fg)]";
  const icon = mine ? clockBrandUrl : late ? clockRedUrl : clockAmberUrl;
  return (
    <span
      className={cn(
        "flex shrink-0 items-center gap-[4px] rounded-full px-[8px] py-[3px] text-[11px] font-semibold leading-[16px] tabular-nums",
        tone,
      )}
    >
      <MaskIcon src={icon} size={12} />
      {mine ? `On it · ${clock(sec)}` : clock(sec)}
    </span>
  );
}

function CallCard({
  call,
  sec,
  selected,
  onOpen,
  onAccept,
  onDone,
  onPass,
  onHelp,
}: Readonly<{
  call: CallView;
  sec: number;
  selected: boolean;
  onOpen: () => void;
  onAccept: () => void;
  onDone: () => void;
  onPass: () => void;
  onHelp: () => void;
}>) {
  const mine = call.status === "accepted";
  const done = call.status === "done" || call.status === "cancelled";
  const tile = tableLabel(call);
  return (
    <article
      className={cn(
        "relative flex flex-col gap-[14px] rounded-[16px] bg-[var(--color-panel-bg)] p-[16px] transition-shadow",
        mine ? "border-2 border-[var(--color-brand-primary)]" : "border border-[var(--color-border-subtle)]",
        mine && !selected && "lg:border-[var(--color-border-strong)]",
        done && "opacity-70",
      )}
    >
      <Show when={mine}>
        <button
          type="button"
          onClick={onOpen}
          aria-label={`Open ${tile.label} ${tile.number} · ${call.reasonLabel ?? "Call"}`}
          className="absolute inset-0 rounded-[14px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-border-focus)]"
        />
      </Show>
      <div className="pointer-events-none relative flex items-start gap-[12px]">
        <TableTile label={tile.label} number={tile.number} tone={mine ? "brand" : done ? "positive" : "warning"} />
        <div className="flex min-w-0 flex-1 flex-col gap-[2px]">
          <h3 className="text-[16px] font-semibold leading-[22px] text-[var(--color-text-primary)]">
            {call.reasonLabel ?? "Call"}
          </h3>
          <p className="text-[13px] leading-[18px] text-[var(--color-text-muted)]">
            {call.source === "kitchen" ? "From the kitchen" : "From a guest"}
          </p>
        </div>
        <TimerPill call={call} sec={sec} />
        <Show when={done}>
          <span className="shrink-0 text-[12px] font-medium leading-[16px] text-[var(--color-done-fg)]">
            {call.status === "cancelled" ? "Cancelled" : `Done in ${clock(sec)}`}
          </span>
        </Show>
      </div>
      <Show when={!!call.note && !done}>
        <p className="pointer-events-none relative rounded-[10px] bg-[var(--color-kbd-bg)] px-[12px] py-[10px] text-[13px] leading-[18px] text-[var(--color-text-primary)]">
          {call.note}
        </p>
      </Show>
      <Show when={!done}>
        <div className="relative flex gap-[8px]">
          <PillButton tone="outline" size={14} className="px-[16px]" onClick={mine ? onHelp : onPass}>
            {mine ? "Call for help" : "Pass"}
          </PillButton>
          <PillButton
            tone={mine ? "go" : "brand"}
            size={14}
            className="flex-1"
            icon={mine ? checkUrl : bellServiceUrl}
            onClick={mine ? onDone : onAccept}
          >
            {mine ? "Mark as done" : "Accept call"}
          </PillButton>
        </div>
      </Show>
    </article>
  );
}

/* ── Accepted call detail: desktop panel + mobile page ── */

function TimerCard({ sec }: Readonly<{ sec: number }>) {
  const mm = String(Math.floor(sec / 60)).padStart(2, "0");
  const ss = String(sec % 60).padStart(2, "0");
  return (
    <div className="flex flex-col items-center gap-[6px] rounded-[20px] bg-[var(--color-brand-primary)] p-[20px] text-center text-white">
      <p className="text-[11px] font-semibold uppercase leading-[16px]">You accepted {clock(sec)} ago</p>
      <p className="text-[44px] font-semibold leading-[52px] tracking-[-0.88px] tabular-nums">
        {mm}:{ss}
      </p>
    </div>
  );
}

function WhereCard({ call }: Readonly<{ call: CallView }>) {
  return (
    <section className="flex flex-col gap-[12px] rounded-[16px] border border-[var(--color-border-subtle)] bg-[var(--color-panel-bg)] p-[16px]">
      <div className="flex items-baseline justify-between gap-[8px]">
        <h3 className="text-[15px] font-semibold leading-[20px] text-[var(--color-text-primary)]">Table</h3>
        <span className="truncate text-[13px] leading-[18px] text-[var(--color-text-muted)]">
          {call.tableId ? call.tableId.slice(0, 8) : "No table on this call"}
        </span>
      </div>
      {/* Table labels and the floor plan have no reachable backend data for Waiter (Gap 3/9,
          flagged-kitchen.md) — showing the honest gap instead of a fabricated floor layout. */}
      <p className="text-[13px] leading-[18px] text-[var(--color-text-muted)]">
        Table names and the floor plan aren't available to this role yet — flagged in
        flagged-kitchen.md.
      </p>
    </section>
  );
}

function RequestCard({ call, order, onOrder }: Readonly<{ call: CallView; order: OrderView | null; onOrder: () => void }>) {
  return (
    <section className="flex flex-col gap-[10px] rounded-[16px] border border-[var(--color-border-subtle)] bg-[var(--color-panel-bg)] p-[16px]">
      <Show when={!!call.note}>
        <p className="text-[12px] font-medium leading-[16px] text-[var(--color-text-muted)]">Guest note</p>
        <p className="text-[15px] leading-[22px] text-[var(--color-text-primary)]">{call.note}</p>
        <span className="h-px bg-[var(--color-border-subtle)]" aria-hidden="true" />
      </Show>
      <Show
        when={!!order}
        fallback={
          <p className="text-[13px] leading-[18px] text-[var(--color-text-muted)]">
            {call.linkedOrderId ? "Loading linked order…" : "No open order on this table yet"}
          </p>
        }
      >
        {order && (
          <button type="button" onClick={onOrder} className="flex items-center gap-[8px] text-left">
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="text-[14px] font-semibold leading-[20px] text-[var(--color-text-primary)]">
                Open order · {order.ref}
              </span>
              <span className="text-[13px] leading-[18px] text-[var(--color-text-muted)]">
                {order.lines.length} items · {formatMoney(order.total)}
              </span>
            </span>
            <MaskIcon src={chevronRightUrl} size={18} className="text-[var(--color-text-muted)]" />
          </button>
        )}
      </Show>
    </section>
  );
}

function CallDetail({
  call,
  sec,
  order,
  onDone,
  onAdd,
  onHelp,
  onOrder,
}: Readonly<{
  call: CallView;
  sec: number;
  order: OrderView | null;
  onDone: () => void;
  onAdd: () => void;
  onHelp: () => void;
  onOrder: () => void;
}>) {
  return (
    <div className="@container/panel flex flex-col gap-[16px]">
      <div className="flex flex-col gap-[16px] @[560px]/panel:grid @[560px]/panel:grid-cols-2 @[560px]/panel:items-start">
        <div className="flex flex-col gap-[16px]">
          <TimerCard sec={sec} />
          <div className="hidden @[560px]/panel:block">
            <RequestCard call={call} order={order} onOrder={onOrder} />
          </div>
        </div>
        <WhereCard call={call} />
        <div className="@[560px]/panel:hidden">
          <RequestCard call={call} order={order} onOrder={onOrder} />
        </div>
      </div>
      <div className="flex flex-wrap gap-[8px] @[560px]/panel:flex-nowrap @[560px]/panel:gap-[12px]">
        <PillButton tone="go" icon={checkUrl} className="h-[48px] w-full @[560px]/panel:w-auto @[560px]/panel:flex-1" onClick={onDone}>
          Mark as done
        </PillButton>
        <PillButton tone="outline" className="flex-1 py-[14px] @[560px]/panel:flex-none @[560px]/panel:px-[22px]" onClick={onAdd}>
          Add to order
        </PillButton>
        <PillButton tone="outline" className="flex-1 py-[14px] @[560px]/panel:flex-none @[560px]/panel:px-[22px]" onClick={onHelp}>
          Call for help
        </PillButton>
      </div>
    </div>
  );
}

function useIsLg() {
  const [lg, setLg] = useState(() => window.matchMedia("(min-width: 1024px)").matches);
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1024px)");
    const on = () => setLg(mq.matches);
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);
  return lg;
}

/**
 * @figma-screen Waiter · Calls
 * @figma-node   2106:41
 * @figma-url    https://www.figma.com/design/dsroCp3uKgv0ksHAbiB2en/Servd?node-id=2106-41
 * @figma-mobile 2106:41
 * @figma-tablet 2116:920
 * @figma-verified 2026-12-18
 * @route /waiter/calls
 * @figma-note Waiter calls list. Active-call overlay is 2106:205. Figma page "Waiter & Kitchen" →
 *   "Waiter app · All flows" (2245:1553). Waiter app still on mock (NOTE-25).
 */
export function WaiterCallsScreen() {
  const { user } = useAuth();
  const { toast } = useToast();
  const branchId = user?.homeBranchId ?? null;
  const isLg = useIsLg();
  const [filter, setFilter] = useState<Filter>("waiting");
  const [calls, setCalls] = useState<CallView[]>([]);
  const [linkedOrder, setLinkedOrder] = useState<OrderView | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [pageOpen, setPageOpen] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());

  const load = useCallback(async () => {
    if (!branchId) return;
    try {
      const rows = await apiClient.get<CallView[]>(EP.STAFF_BRANCH_CALLS(branchId));
      setCalls(rows ?? []);
    } catch (err) {
      toast(err instanceof ApiError ? resolveError(err).message : "Could not load calls.", "error");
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
      sseClient.subscribe("call.call.created", onEvent),
      sseClient.subscribe("call.call.accepted", onEvent),
      sseClient.subscribe("call.call.passed", onEvent),
      sseClient.subscribe("call.call.done", onEvent),
      sseClient.subscribe("call.call.cancelled", onEvent),
    ];
    return () => {
      window.clearTimeout(debounce);
      unsubs.forEach((u) => u());
    };
  }, [load]);

  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 1_000);
    return () => window.clearInterval(id);
  }, []);

  const secOf = (c: CallView) =>
    c.status === "accepted" && c.acceptedAt
      ? secondsSince(c.acceptedAt, nowMs)
      : c.status === "done" && c.doneAt
        ? Math.max(0, Math.floor((new Date(c.doneAt).getTime() - new Date(c.createdAt).getTime()) / 1000))
        : secondsSince(c.createdAt, nowMs);

  const mine = calls.filter((c) => c.status === "accepted");
  const waiting = calls.filter((c) => c.status === "waiting");
  const done = calls.filter((c) => c.status === "done" || c.status === "cancelled");
  const selected = useMemo(
    () => calls.find((c) => c.id === selectedId && c.status === "accepted") ?? mine[0] ?? null,
    [calls, selectedId, mine],
  );

  useEffect(() => {
    if (!selected?.linkedOrderId) {
      setLinkedOrder(null);
      return;
    }
    let cancelled = false;
    apiClient
      .get<OrderView>(EP.STAFF_ORDER(selected.linkedOrderId))
      .then((o) => {
        if (!cancelled) setLinkedOrder(o);
      })
      .catch(() => {
        if (!cancelled) setLinkedOrder(null);
      });
    return () => {
      cancelled = true;
    };
  }, [selected?.linkedOrderId]);

  async function run(action: () => Promise<unknown>, successMsg: string) {
    try {
      await action();
      toast(successMsg, "success");
      await load();
    } catch (err) {
      toast(err instanceof ApiError ? resolveError(err).message : "That action failed.", "error");
    }
  }

  function accept(c: CallView) {
    setSelectedId(c.id);
    run(() => apiClient.post(EP.STAFF_CALL_ACCEPT(c.id), {}), "You’re on it. The guest has been told.");
  }
  function markDone(c: CallView) {
    setPageOpen(false);
    run(() => apiClient.post(EP.STAFF_CALL_DONE(c.id), {}), "Call marked as done");
  }
  function pass(c: CallView) {
    run(() => apiClient.post(EP.STAFF_CALL_PASS(c.id), {}), "Call passed back to the floor");
  }
  // "Call for help" and "Add to order" have no dedicated backend action on a call — the mock's
  // local toasts are kept as a visible affordance (per the never-drop rule) with an honest note
  // instead of a fabricated server call. See product-gap.md #9 for the tracking issue.
  const help = () => toast("This isn't available yet — ask a manager for now.", "info");
  const addToOrder = () => toast("Adding items from here isn't available yet.", "info");
  const openOrder = (o: OrderView) => toast(`Order ${o.ref} · ${formatMoney(o.total)}`, "info");
  function open(c: CallView) {
    setSelectedId(c.id);
    if (!isLg) setPageOpen(true);
  }

  const waitingCount = waiting.length;
  const doneToday = done.length;
  const respondedCalls = calls.filter((c) => c.responseSeconds !== null);
  const avgResponse =
    respondedCalls.length === 0
      ? "—"
      : clock(Math.round(respondedCalls.reduce((sum, c) => sum + (c.responseSeconds ?? 0), 0) / respondedCalls.length));

  const card = (c: CallView) => (
    <CallCard
      key={c.id}
      call={c}
      sec={secOf(c)}
      selected={selected?.id === c.id}
      onOpen={() => open(c)}
      onAccept={() => accept(c)}
      onDone={() => markDone(c)}
      onPass={() => pass(c)}
      onHelp={help}
    />
  );

  return (
    <WaiterShell>
      <div className="flex flex-1 gap-[24px]">
        <div className="flex w-full flex-col gap-[16px] lg:w-[400px] lg:shrink-0">
          <PageTitle
            title="Calls"
            subtitle={
              waitingCount === 0
                ? "No tables are waiting on your floor"
                : `${waitingCount} ${waitingCount === 1 ? "table is" : "tables are"} waiting`
            }
          />
          <FilterChips
            label="Filter calls"
            value={filter}
            onChange={setFilter}
            items={[
              { value: "waiting", label: "Waiting", count: waitingCount },
              { value: "mine", label: "Mine", count: mine.length },
              { value: "done", label: "Done", count: doneToday },
            ]}
          />

          <Show when={filter !== "done" && mine.length > 0}>
            <section className="flex flex-col gap-[12px]">
              <SectionLabel>You’re on it</SectionLabel>
              <Repeat each={mine}>{card}</Repeat>
            </section>
          </Show>

          <Show when={filter === "waiting"}>
            <section className="flex flex-col gap-[12px]">
              <SectionLabel>Waiting</SectionLabel>
              <Show
                when={waiting.length > 0}
                fallback={
                  <p className="rounded-[16px] border border-dashed border-[var(--color-border-subtle)] px-[16px] py-[24px] text-center text-[14px] leading-[20px] text-[var(--color-text-muted)]">
                    No one is waiting. New calls show up here.
                  </p>
                }
              >
                <Repeat each={waiting}>{card}</Repeat>
              </Show>
            </section>
          </Show>

          <Show when={filter === "mine" && mine.length === 0}>
            <p className="rounded-[16px] border border-dashed border-[var(--color-border-subtle)] px-[16px] py-[24px] text-center text-[14px] leading-[20px] text-[var(--color-text-muted)]">
              You’re not on any call. Accept one from Waiting.
            </p>
          </Show>

          <Show when={filter === "done"}>
            <section className="flex flex-col gap-[12px]">
              <SectionLabel>Done today</SectionLabel>
              <Repeat each={[...done].reverse()}>{card}</Repeat>
            </section>
          </Show>

          <TodaySummary
            className="lg:hidden"
            stats={[
              { value: String(doneToday), label: "answered today" },
              { value: avgResponse, label: "avg response" },
              { value: String(waitingCount), label: "waiting now" },
            ]}
          />
        </div>

        {/* Desktop detail panel */}
        <section
          aria-label="Call detail"
          className="sticky top-[88px] hidden h-[calc(100dvh-112px)] min-w-0 flex-1 flex-col overflow-hidden rounded-[20px] border border-[var(--color-border-subtle)] bg-[var(--color-panel-bg)] lg:flex"
        >
          <Show
            when={!!selected}
            fallback={
              <div className="flex flex-1 flex-col items-center justify-center gap-[6px] p-[24px] text-center">
                <p className="text-[16px] font-semibold leading-[22px] text-[var(--color-text-primary)]">No call open</p>
                <p className="text-[13px] leading-[18px] text-[var(--color-text-muted)]">
                  Accept a call and its table, note and order show here.
                </p>
              </div>
            }
          >
            {selected && (
              <>
                <h2 className="border-b border-[var(--color-border-subtle)] px-[16px] py-[14px] text-[16px] font-semibold leading-[22px] text-[var(--color-text-primary)]">
                  {selected.reasonLabel ?? "Call"}
                </h2>
                <div className="overflow-y-auto px-[16px] pb-[24px] pt-[20px]">
                  <CallDetail
                    call={selected}
                    sec={secOf(selected)}
                    order={linkedOrder}
                    onDone={() => markDone(selected)}
                    onAdd={addToOrder}
                    onHelp={help}
                    onOrder={() => linkedOrder && openOrder(linkedOrder)}
                  />
                </div>
              </>
            )}
          </Show>
        </section>
      </div>

      {/* Mobile / tablet order-more page (Figma 6006:2622) */}
      <Show when={pageOpen && !isLg && !!selected}>
        {selected && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label={selected.reasonLabel ?? "Call"}
            className="fixed inset-0 z-[120] flex flex-col bg-[var(--color-page-bg)] animate-[menu-sheet-in_240ms_cubic-bezier(0.32,0.72,0,1)] motion-reduce:animate-none"
          >
            <div className="flex h-[56px] shrink-0 items-center gap-[8px] border-b border-[var(--color-border-subtle)] bg-[var(--color-panel-bg)] px-[8px]">
              <button
                type="button"
                onClick={() => setPageOpen(false)}
                aria-label="Back to calls"
                className="flex size-[40px] items-center justify-center rounded-full hover:bg-[var(--color-page-bg)]"
              >
                <MaskIcon src={chevronRightUrl} size={18} className="rotate-180 text-[var(--color-text-primary)]" />
              </button>
              <h2 className="text-[16px] font-semibold leading-[22px] text-[var(--color-text-primary)]">
                {selected.reasonLabel ?? "Call"}
              </h2>
            </div>
            <div className="flex-1 overflow-y-auto px-[16px] pb-[max(24px,env(safe-area-inset-bottom))] pt-[20px]">
              <div className="mx-auto max-w-[560px]">
                <CallDetail
                  call={selected}
                  sec={secOf(selected)}
                  order={linkedOrder}
                  onDone={() => markDone(selected)}
                  onAdd={addToOrder}
                  onHelp={help}
                  onOrder={() => linkedOrder && openOrder(linkedOrder)}
                />
              </div>
            </div>
          </div>
        )}
      </Show>
    </WaiterShell>
  );
}
