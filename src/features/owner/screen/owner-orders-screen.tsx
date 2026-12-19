import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import { useSearchParams } from "react-router-dom";
import { OwnerShell } from "../layout/owner-shell";
import { useToast } from "@shared/context/toast-context";
import { useAuth } from "@shared/context/auth-context";
import { cn } from "@shared/utils/cn";
import { Modal } from "@ui/components/modal";
import { ConfirmDialog } from "@ui/components/confirm-dialog";
import { apiClient } from "@shared/services/api-client";
import { EP } from "@shared/constants/endpoints";
import { sseClient } from "@shared/services/sse-client";
import { ApiError } from "@shared/types/api-error";
import { resolveError } from "@shared/api/codes";
import { formatMoney } from "@shared/utils/money";
import type { OrderStatus, OrderView, TicketView } from "../types/orders";
import type { OwnerTable } from "../types/tables";
import caretDownIcon from "@ui/assets/orders/caret-down.svg";
import nextStepIcon from "@ui/assets/orders/next-step.svg";
import noteIcon from "@ui/assets/orders/note.svg";
import playIcon from "@ui/assets/orders/play.svg";
import pausedIcon from "@ui/assets/orders/paused.svg";
import overtimeTimerIcon from "@ui/assets/orders/overtime-timer.svg";
import markReadyIcon from "@ui/assets/orders/mark-ready.svg";
import addTimeIcon from "@ui/assets/orders/add-time.svg";
import timerIcon from "@ui/assets/orders/timer.svg";
import readyServeIcon from "@ui/assets/orders/ready-serve.svg";
import markServedIcon from "@ui/assets/orders/mark-served.svg";
import servedIcon from "@ui/assets/orders/served.svg";

/* ------------------------------------------------------------------ */
/* Tabs                                                                */
/* ------------------------------------------------------------------ */

type Tab = Exclude<OrderStatus, "voided">;

const TABS: { id: Tab; label: string }[] = [
  { id: "incoming", label: "Incoming" },
  { id: "preparing", label: "Preparing" },
  { id: "ready", label: "Ready" },
  { id: "served", label: "Served" },
];

const EMPTY: Record<Tab, string> = {
  incoming: "No new orders right now. They’ll show up here as guests order.",
  preparing:
    "Nothing in the kitchen. Start preparing an incoming order to see it here.",
  ready: "No orders waiting to be served.",
  served: "No orders served yet today.",
};

/* ------------------------------------------------------------------ */
/* Formatting                                                          */
/* ------------------------------------------------------------------ */

const clock = (iso: string) =>
  new Date(iso).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
const minsBetween = (a: string, bMs: number) =>
  Math.max(0, Math.floor((bMs - new Date(a).getTime()) / 60_000));
const plural = (n: number, one: string, many = `${one}s`) =>
  `${n} ${n === 1 ? one : many}`;
const agoLabel = (t: string, now: number) => {
  const m = minsBetween(t, now);
  return m === 0 ? "just now" : `${plural(m, "min")} ago`;
};
const countLabel = (o: OrderView) =>
  `${plural(
    o.lines.reduce((s, l) => s + l.qty, 0),
    "item",
  )} · ${plural(o.lines.length, "plate")}`;
const lineOptions = (l: OrderView["lines"][number]) =>
  [l.variationLabel, ...l.sideLabels].filter(Boolean).join(" · ");

/* ------------------------------------------------------------------ */
/* Pieces                                                              */
/* ------------------------------------------------------------------ */

function Icon({ src, size = 16 }: { src: string; size?: number }) {
  return (
    <img
      src={src}
      alt=""
      aria-hidden="true"
      width={size}
      height={size}
      className="block shrink-0"
      style={{ width: size, height: size }}
    />
  );
}

type Tone = "purple" | "amber" | "red" | "blue" | "green";
const TONES: Record<Tone, string> = {
  purple: "bg-[#ece6fb] text-[#5b3fb0]",
  amber: "bg-[#fcebcf] text-[#8a5a06]",
  red: "bg-[#fbe1ec] text-[var(--color-text-danger)]",
  blue: "bg-[#dce6fb] text-[#1e3a8a]",
  green: "bg-[#ddf3e4] text-[#1b6b3a]",
};

function StatusPill({
  tone,
  icon,
  children,
}: {
  tone: Tone;
  icon?: string;
  children: ReactNode;
}) {
  return (
    <span
      className={cn(
        "flex shrink-0 items-center gap-[6px] overflow-clip rounded-[99px] px-[10px] py-[4px] text-[11px] font-semibold leading-[14px] tracking-[-0.044px] whitespace-nowrap",
        TONES[tone],
      )}
    >
      {icon && <Icon src={icon} size={14} />}
      {children}
    </span>
  );
}

function ActionButton({
  variant,
  icon,
  children,
  onClick,
  disabled,
}: {
  variant: "primary" | "secondary" | "danger";
  icon?: string;
  children: ReactNode;
  onClick: () => void;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={cn(
        "flex shrink-0 items-center gap-[8px] overflow-clip rounded-[999px] px-[18px] py-[10px] text-[14px] font-medium leading-[20px] tracking-[-0.056px] whitespace-nowrap transition-colors disabled:cursor-not-allowed disabled:opacity-60",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-border-focus)] focus-visible:ring-offset-2",
        variant === "primary"
          ? "bg-[var(--color-brand-primary)] text-white hover:opacity-90"
          : variant === "danger"
            ? "bg-[#fbe1ec] text-[var(--color-text-danger)] hover:opacity-90"
            : "bg-[#efefed] text-[var(--color-text-primary)] hover:bg-[#e4e4e1]",
      )}
    >
      {icon && <Icon src={icon} />}
      {children}
    </button>
  );
}

function OrderLines({ order }: { order: OrderView }) {
  return (
    <>
      {order.lines.map((l) => (
        <div key={l.id} className="flex w-full items-start gap-[14px]">
          <span className="shrink-0 rounded-[6px] bg-[#efefed] px-[8px] py-[2px] text-[14px] font-semibold leading-[20px] tracking-[-0.056px] whitespace-nowrap text-[var(--color-text-primary)]">
            {l.qty}×
          </span>
          <div className="flex min-w-0 flex-1 flex-col gap-[2px]">
            <p className="text-[15px] leading-[20px] tracking-[-0.06px] text-[var(--color-text-primary)]">
              {l.itemName}
            </p>
            {lineOptions(l) && (
              <p className="text-[13px] leading-[18px] tracking-[-0.026px] text-[var(--color-text-muted)]">
                {lineOptions(l)}
              </p>
            )}
          </div>
          <p className="shrink-0 text-[14px] leading-[20px] tracking-[-0.056px] whitespace-nowrap text-[var(--color-text-primary)]">
            {formatMoney(l.lineTotal)}
          </p>
        </div>
      ))}
      {order.note && (
        <div className="flex w-full items-start gap-[10px] overflow-clip rounded-[8px] bg-[var(--color-page-bg)] px-[12px] py-[10px]">
          <span className="pt-px">
            <Icon src={noteIcon} />
          </span>
          <p className="min-w-0 flex-1 text-[13px] leading-[18px] tracking-[-0.026px] text-[var(--color-text-primary)]">
            {order.note}
          </p>
        </div>
      )}
    </>
  );
}

function OrderCard({
  order,
  tableLabel,
  now,
  onStart,
  onMarkReady,
  onMarkServed,
  onAddTime,
  onVoid,
  onView,
  onCollectCash,
  busy,
}: {
  order: OrderView;
  tableLabel: string;
  now: number;
  onStart: () => void;
  onMarkReady: () => void;
  onMarkServed: () => void;
  onAddTime: () => void;
  onVoid: () => void;
  onView: () => void;
  onCollectCash: () => void;
  busy: boolean;
}) {
  const elapsed = order.startedAt ? minsBetween(order.startedAt, now) : 0;
  const overBy = order.status === "preparing" ? elapsed - order.prepTargetMinutes : 0;
  const overTime = order.status === "preparing" && overBy > 0;

  let meta = "";
  let status: ReactNode = null;
  if (order.status === "incoming") {
    meta = `Placed ${clock(order.placedAt)} · ${agoLabel(order.placedAt, now)} · ${countLabel(order)}`;
    status = <StatusPill tone="purple">New order</StatusPill>;
  } else if (order.status === "preparing") {
    meta = `Started ${clock(order.startedAt ?? order.placedAt)} · ${agoLabel(order.startedAt ?? order.placedAt, now)} · ${countLabel(order)}`;
    status = overTime ? (
      <StatusPill tone="red" icon={pausedIcon}>
        Paused · {plural(overBy, "min")} over
      </StatusPill>
    ) : (
      <StatusPill tone="amber" icon={timerIcon}>
        {plural(order.prepTargetMinutes - elapsed, "min")} left
      </StatusPill>
    );
  } else if (order.status === "ready") {
    meta = `Ready ${clock(order.readyAt ?? order.placedAt)} · waiting ${plural(minsBetween(order.readyAt ?? order.placedAt, now), "min")} · ${countLabel(order)}`;
    status = (
      <StatusPill tone="blue" icon={readyServeIcon}>
        Ready to serve
      </StatusPill>
    );
  } else {
    meta = `Placed ${clock(order.placedAt)} · Served ${clock(order.servedAt ?? order.placedAt)} · took ${plural(minsBetween(order.placedAt, new Date(order.servedAt ?? order.placedAt).getTime()), "min")}`;
    status = (
      <StatusPill tone="green" icon={servedIcon}>
        Served {clock(order.servedAt ?? order.placedAt)}
      </StatusPill>
    );
  }

  return (
    <article
      aria-label={`${tableLabel}, ${order.ref}`}
      className={cn(
        "flex w-full flex-col gap-[18px] rounded-[12px] bg-[var(--color-panel-bg)] px-[28px] py-[24px]",
        overTime
          ? "border-[1.5px] border-[var(--color-text-danger)]"
          : "border border-[var(--color-border-subtle)]",
      )}
    >
      {/* Header */}
      <div className="flex w-full items-start gap-[16px]">
        <div
          aria-hidden="true"
          className="flex size-[52px] shrink-0 flex-col items-center justify-center overflow-clip rounded-[12px] bg-[#dce6fb] whitespace-nowrap text-[var(--color-brand-primary)]"
        >
          <span className="text-[10px] font-semibold leading-[12px] tracking-[-0.04px]">
            TABLE
          </span>
          <span className="text-[16px] font-medium leading-[24px] tracking-[-0.096px]">
            {tableLabel.replace(/^Table\s*/i, "")}
          </span>
        </div>
        <div className="flex min-w-0 flex-1 flex-col gap-[4px]">
          <div className="flex w-full flex-wrap items-center gap-x-[10px] gap-y-[4px]">
            <h3 className="text-[16px] font-medium leading-[24px] tracking-[-0.096px] whitespace-nowrap text-[var(--color-text-primary)]">
              {tableLabel}
            </h3>
            <span className="text-[14px] leading-[20px] tracking-[-0.056px] whitespace-nowrap text-[var(--color-text-muted)]">
              {order.ref}
            </span>
            <span
              className={cn(
                "rounded-[99px] px-[8px] py-[2px] text-[11px] font-semibold leading-[14px] tracking-[-0.044px] whitespace-nowrap",
                order.paymentState === "paid"
                  ? "bg-[#ddf3e4] text-[#1b6b3a]"
                  : "bg-[#fcebcf] text-[#8a5a06]",
              )}
            >
              {order.paymentState === "paid" ? "Paid" : "Unpaid"}
            </span>
          </div>
          <p className="text-[14px] leading-[20px] tracking-[-0.056px] text-[var(--color-text-muted)]">
            {meta}
          </p>
        </div>
        <div className="flex shrink-0 flex-col items-end gap-[8px]">
          <p className="text-[16px] font-medium leading-[24px] tracking-[-0.096px] whitespace-nowrap text-[var(--color-text-primary)]">
            {formatMoney(order.total)}
          </p>
          {status}
        </div>
      </div>

      {/* Items */}
      <div className="flex w-full flex-col gap-[12px] border-t border-[var(--color-border-subtle)] pt-[18px] md:pl-[68px]">
        <OrderLines order={order} />
      </div>

      {/* Over-time prompt */}
      {overTime && (
        <div
          role="alert"
          className="flex w-full items-center gap-[12px] overflow-clip rounded-[10px] bg-[#fbe1ec] px-[16px] py-[14px]"
        >
          <Icon src={overtimeTimerIcon} size={18} />
          <div className="flex min-w-0 flex-1 flex-col gap-[2px]">
            <p className="text-[15px] leading-[20px] tracking-[-0.06px] text-[var(--color-text-primary)]">
              This order has passed its {order.prepTargetMinutes} min prep time
            </p>
            <p className="text-[13px] leading-[18px] tracking-[-0.026px] text-[var(--color-text-muted)]">
              The timer is paused. Add more time, or mark it ready if it’s done.
            </p>
          </div>
        </div>
      )}

      {/* Actions */}
      {(order.status !== "served" || order.paymentState !== "paid") && (
        <div className="flex flex-wrap items-start gap-[10px] md:pl-[68px]">
          {order.status === "incoming" && (
            <>
              <ActionButton variant="primary" icon={playIcon} onClick={onStart} disabled={busy}>
                Start preparing
              </ActionButton>
              <ActionButton variant="secondary" onClick={onView} disabled={busy}>
                View order
              </ActionButton>
              <ActionButton variant="danger" onClick={onVoid} disabled={busy}>
                Void
              </ActionButton>
            </>
          )}
          {order.status === "preparing" && (
            <>
              <ActionButton variant="primary" icon={markReadyIcon} onClick={onMarkReady} disabled={busy}>
                Mark as ready
              </ActionButton>
              <ActionButton variant="secondary" icon={addTimeIcon} onClick={onAddTime} disabled={busy}>
                Add 5 mins
              </ActionButton>
              <ActionButton variant="danger" onClick={onVoid} disabled={busy}>
                Void
              </ActionButton>
            </>
          )}
          {order.status === "ready" && (
            <>
              <ActionButton variant="primary" icon={markServedIcon} onClick={onMarkServed} disabled={busy}>
                Mark as served
              </ActionButton>
              <ActionButton variant="secondary" onClick={onView} disabled={busy}>
                View order
              </ActionButton>
            </>
          )}
          {order.paymentState !== "paid" && (
            <ActionButton variant="secondary" onClick={onCollectCash} disabled={busy}>
              Collect cash
            </ActionButton>
          )}
        </div>
      )}
    </article>
  );
}

function RangePicker({
  value,
  onChange,
}: {
  value: string;
  onChange: (r: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const options = ["Today", "Yesterday", "Last 7 days"];
  return (
    <div ref={ref} className="relative shrink-0">
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="flex items-center gap-[6px] overflow-clip rounded-[999px] border border-[var(--color-border-subtle)] px-[14px] py-[10px] text-[14px] font-medium leading-[20px] tracking-[-0.056px] whitespace-nowrap text-[var(--color-text-primary)] transition-colors hover:bg-[var(--color-page-bg)]"
      >
        {value}
        <span className={cn("transition-transform", open && "rotate-180")}>
          <Icon src={caretDownIcon} />
        </span>
      </button>
      {open && (
        <div
          role="menu"
          className="absolute right-0 top-[calc(100%+8px)] z-20 flex w-[180px] flex-col gap-[2px] rounded-[12px] border border-[var(--color-border-subtle)] bg-[var(--color-panel-bg)] p-[6px] shadow-[0px_8px_24px_0px_#0000001f]"
        >
          {options.map((o) => (
            <button
              key={o}
              type="button"
              role="menuitemradio"
              aria-checked={o === value}
              onClick={() => {
                onChange(o);
                setOpen(false);
              }}
              className={cn(
                "flex h-[36px] items-center rounded-[8px] px-[10px] text-left text-[14px] leading-[20px] text-[var(--color-text-primary)] hover:bg-[#ececea]",
                o === value ? "bg-[#ececea] font-semibold" : "font-medium",
              )}
            >
              {o}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Screen                                                              */
/* ------------------------------------------------------------------ */

const POLL_MS = 10_000;

/**
 * @figma-screen Owner · Orders (board)
 * @figma-node   181:7381
 * @figma-url    https://www.figma.com/design/dsroCp3uKgv0ksHAbiB2en/Servd?node-id=181-7381
 * @figma-mobile 2048:7450
 * @figma-tablet 2048:7524
 * @figma-verified 2026-12-18
 * @route /owner/orders
 * @figma-note Kanban order board. State frames: Incoming 181:7381, Preparing 181:7686, Ready
 *   181:7956, Served 181:8165. Figma page "Business owner" → "Servd · Orders" (179:7275). Wired real
 *   via /staff/branches/:id/orders + tickets + SSE (NOTE-26/29); "Collect cash" + Void added beyond
 *   design (NOTE-30/27).
 */
export function OwnerOrdersScreen() {
  const { toast } = useToast();
  const { user } = useAuth();
  const [params, setParams] = useSearchParams();
  const tabParam = params.get("tab") as Tab | null;
  const tab: Tab = TABS.some((t) => t.id === tabParam) ? tabParam! : "incoming";

  const branchId = user?.homeBranchId ?? null;

  const [now, setNow] = useState(() => Date.now());
  const [orders, setOrders] = useState<OrderView[]>([]);
  const [tickets, setTickets] = useState<TicketView[]>([]);
  const [tables, setTables] = useState<OwnerTable[]>([]);
  const [loading, setLoading] = useState(true);
  const [viewing, setViewing] = useState<OrderView | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [voidTarget, setVoidTarget] = useState<OrderView | null>(null);

  const load = useCallback(async () => {
    if (!branchId) return;
    try {
      const [o, t, tb] = await Promise.all([
        apiClient.get<OrderView[]>(EP.STAFF_BRANCH_ORDERS(branchId)),
        apiClient.get<TicketView[]>(EP.STAFF_BRANCH_TICKETS(branchId)),
        apiClient.get<OwnerTable[]>(EP.OWNER_TABLES),
      ]);
      setOrders(o ?? []);
      setTickets(t ?? []);
      setTables(tb ?? []);
    } catch (err) {
      toast(err instanceof ApiError ? resolveError(err).message : "Could not load orders.", "error");
    } finally {
      setLoading(false);
    }
  }, [branchId, toast]);

  useEffect(() => {
    load();
    const id = window.setInterval(load, POLL_MS);
    return () => window.clearInterval(id);
  }, [load]);

  // Real-time: refresh the board the moment an order/ticket event comes in over SSE, instead of
  // waiting for the next poll tick. The poll above stays as a fallback for a dropped connection.
  useEffect(() => {
    let debounce: number | undefined;
    const onEvent = () => {
      window.clearTimeout(debounce);
      debounce = window.setTimeout(load, 150);
    };
    const unsubs = [
      sseClient.subscribe("order.order.created", onEvent),
      sseClient.subscribe("order.order.status_changed", onEvent),
      sseClient.subscribe("order.ticket.updated", onEvent),
    ];
    return () => {
      window.clearTimeout(debounce);
      unsubs.forEach((u) => u());
    };
  }, [load]);

  // Keep relative times and prep timers live between polls.
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 15_000);
    return () => window.clearInterval(id);
  }, []);

  const tableLabel = useCallback(
    (tableId: string | null) => {
      if (!tableId) return "No table";
      return tables.find((t) => t.id === tableId)?.label ?? "Table";
    },
    [tables],
  );

  const ticketFor = useCallback(
    (orderId: string) => tickets.find((t) => t.orderId === orderId) ?? null,
    [tickets],
  );

  const byStage = useMemo(() => {
    const map: Record<Tab, OrderView[]> = { incoming: [], preparing: [], ready: [], served: [] };
    orders.forEach((o) => {
      if (o.status === "voided") return;
      map[o.status].push(o);
    });
    map.incoming.sort((a, b) => new Date(b.placedAt).getTime() - new Date(a.placedAt).getTime());
    map.preparing.sort(
      (a, b) => new Date(a.startedAt ?? a.placedAt).getTime() - new Date(b.startedAt ?? b.placedAt).getTime(),
    );
    map.ready.sort(
      (a, b) => new Date(a.readyAt ?? a.placedAt).getTime() - new Date(b.readyAt ?? b.placedAt).getTime(),
    );
    map.served.sort(
      (a, b) => new Date(b.servedAt ?? b.placedAt).getTime() - new Date(a.servedAt ?? a.placedAt).getTime(),
    );
    return map;
  }, [orders]);

  const counts: Record<Tab, number> = {
    incoming: byStage.incoming.length,
    preparing: byStage.preparing.length,
    ready: byStage.ready.length,
    served: byStage.served.length,
  };

  const goTab = (t: Tab) => setParams(t === "incoming" ? {} : { tab: t }, { replace: true });

  async function run(order: OrderView, action: () => Promise<unknown>, successMsg: string) {
    setBusyId(order.id);
    try {
      await action();
      await load();
      toast(successMsg, "success");
    } catch (err) {
      toast(err instanceof ApiError ? resolveError(err).message : "That didn’t go through. Please try again.", "error");
    } finally {
      setBusyId(null);
    }
  }

  const start = (o: OrderView) => {
    const ticket = ticketFor(o.id);
    if (!ticket) {
      toast("No kitchen ticket found for this order yet.", "error");
      return;
    }
    run(o, () => apiClient.post(EP.STAFF_TICKET_START(ticket.id), {}), `${tableLabel(o.tableId)} moved to Preparing`);
  };

  const markReady = (o: OrderView) => {
    const ticket = ticketFor(o.id);
    if (!ticket) {
      toast("No kitchen ticket found for this order yet.", "error");
      return;
    }
    run(o, () => apiClient.post(EP.STAFF_TICKET_READY(ticket.id), {}), `${tableLabel(o.tableId)} marked as ready`);
  };

  const markServed = (o: OrderView) =>
    run(o, () => apiClient.post(EP.STAFF_ORDER_SERVE(o.id), {}), `${tableLabel(o.tableId)} marked as served`);

  const addTime = (o: OrderView) =>
    run(o, () => apiClient.post(EP.STAFF_ORDER_BUMP_PREP(o.id), { addMinutes: 5 }), `Added 5 mins to ${tableLabel(o.tableId)}`);

  const collectCash = (o: OrderView) =>
    run(
      o,
      () =>
        apiClient.post(
          EP.STAFF_PAYMENT_CASH,
          { orderId: o.id },
          { idempotencyKey: crypto.randomUUID() },
        ),
      `${tableLabel(o.tableId)}'s order marked as paid (cash)`,
    );

  const voidOrder = (o: OrderView) => setVoidTarget(o);

  const confirmVoid = () => {
    if (!voidTarget) return;
    const o = voidTarget;
    setVoidTarget(null);
    run(o, () => apiClient.post(EP.STAFF_ORDER_VOID(o.id), {}), `${tableLabel(o.tableId)}'s order was voided`);
  };

  const list = byStage[tab];

  return (
    <OwnerShell pageTitle="Orders">
      <div className="flex min-h-full flex-col px-[24px] pb-[64px] pt-[48px] lg:px-[96px]">
        <div className="mx-auto flex w-full max-w-[1200px] flex-col gap-[28px]">
          <div className="flex w-full items-center gap-[12px]">
            <h1 className="min-w-0 flex-1 text-[44px] font-medium leading-[52px] tracking-[-1.1px] text-[var(--color-text-primary)]">
              Orders
            </h1>
            <RangePicker value="Today" onChange={() => {}} />
          </div>

          {/* Journey tabs */}
          <div
            role="tablist"
            aria-label="Order stages"
            className="flex w-full items-center gap-[8px] overflow-x-auto border-b border-[var(--color-border-subtle)]"
          >
            {TABS.map((t, i) => {
              const active = t.id === tab;
              return (
                <div key={t.id} className="contents">
                  {i > 0 && <Icon src={nextStepIcon} />}
                  <button
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => goTab(t.id)}
                    className={cn(
                      "flex shrink-0 items-center gap-[8px] border-b-2 px-[6px] pb-[12px] pt-[10px] text-[14px] leading-[20px] tracking-[-0.056px] whitespace-nowrap transition-colors",
                      active
                        ? "border-[var(--color-text-primary)] font-semibold text-[var(--color-text-primary)]"
                        : "border-transparent font-medium text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)]",
                    )}
                  >
                    {t.label}
                    <span
                      className={cn(
                        "rounded-[99px] px-[7px] py-px text-[11px] font-semibold leading-[14px] tracking-[-0.044px]",
                        active
                          ? "bg-[var(--color-brand-primary)] text-white"
                          : "bg-[#efefed] text-[var(--color-text-muted)]",
                      )}
                    >
                      {counts[t.id]}
                    </span>
                  </button>
                </div>
              );
            })}
          </div>

          {/* Orders list */}
          <div
            role="tabpanel"
            aria-label={TABS.find((t) => t.id === tab)!.label}
            className="flex w-full flex-col gap-[16px]"
          >
            {loading && (
              <p className="text-[14px] leading-5 text-[var(--color-text-muted)]">Loading orders…</p>
            )}
            {!loading &&
              list.map((o) => (
                <OrderCard
                  key={o.id}
                  order={o}
                  tableLabel={tableLabel(o.tableId)}
                  now={now}
                  busy={busyId === o.id}
                  onStart={() => start(o)}
                  onMarkReady={() => markReady(o)}
                  onMarkServed={() => markServed(o)}
                  onAddTime={() => addTime(o)}
                  onVoid={() => voidOrder(o)}
                  onView={() => setViewing(o)}
                  onCollectCash={() => collectCash(o)}
                />
              ))}
            {!loading && list.length === 0 && (
              <div className="flex w-full flex-col items-center gap-[4px] rounded-[12px] border border-dashed border-[var(--color-border-subtle)] px-[24px] py-[48px] text-center">
                <p className="text-[15px] font-medium leading-[20px] text-[var(--color-text-primary)]">
                  {EMPTY[tab]}
                </p>
              </div>
            )}
          </div>
        </div>
      </div>

      <Modal
        open={!!viewing}
        title={viewing ? `${tableLabel(viewing.tableId)} · ${viewing.ref}` : undefined}
        onClose={() => setViewing(null)}
        contentClassName="max-w-[560px]"
      >
        {viewing && (
          <div className="flex flex-col gap-[12px] px-5 pb-5 pt-4">
            <p className="text-[14px] leading-[20px] text-[var(--color-text-muted)]">
              Placed {clock(viewing.placedAt)} · {countLabel(viewing)} ·{" "}
              {viewing.paymentState === "paid" ? "Paid" : "Unpaid"}
            </p>
            <OrderLines order={viewing} />
            <div className="flex items-center justify-between border-t border-[var(--color-border-subtle)] pt-[12px]">
              <span className="text-[15px] font-medium text-[var(--color-text-primary)]">
                Total
              </span>
              <span className="text-[16px] font-medium text-[var(--color-text-primary)]">
                {formatMoney(viewing.total)}
              </span>
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={!!voidTarget}
        title={voidTarget ? `Void this order for ${tableLabel(voidTarget.tableId)}?` : ""}
        description="This can't be undone. The order will be removed from every tab."
        confirmLabel="Void order"
        danger
        loading={!!voidTarget && busyId === voidTarget.id}
        onConfirm={confirmVoid}
        onCancel={() => setVoidTarget(null)}
      />
    </OwnerShell>
  );
}
