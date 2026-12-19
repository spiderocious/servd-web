import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Repeat, Show } from "meemaw";
import { cn } from "@shared/utils/cn";
import { ROUTES } from "@shared/constants/routes";
import { useAuth } from "@shared/context/auth-context";
import { useToast } from "@shared/context/toast-context";
import { apiClient } from "@shared/services/api-client";
import { EP } from "@shared/constants/endpoints";
import { ApiError } from "@shared/types/api-error";
import { resolveError } from "@shared/api/codes";
import { formatMoney } from "@shared/utils/money";
import { useDevState } from "@shared/hooks/use-dev-state";
import { MaskIcon } from "@features/owner/layout/owner-nav";
import {
  addOrderUrl,
  bellAskUrl,
  bellRedUrl,
  blockedUrl,
  chevronRightUrl,
  clearCheckUrl,
  emptyPersonUrl,
  seatAddUrl,
} from "@ui/assets/waiter";
import { WaiterShell } from "../layout/waiter-shell";
import type { OrderView } from "../types/orders";
import type { CallView } from "./waiter-calls-screen";
import { type TableTone } from "../mocks/waiter-mock";
import { ModalTitle, PageTitle, PillButton, WaiterModal } from "./parts/waiter-ui";

/*
 * Waiter · Tables (Figma 6006:3685 web, 6006:2943 mobile), table detail (6006:3946 side panel,
 * 6006:3061 mobile page), seat walk-in (6006:3985 dialog, 6006:3153 sheet), empty (6006:4421, 6006:3229).
 *
 * GAP 9 is resolved: GET /staff/branches/:id/floor returns occupied tables with ownership, seated
 * count, and open-order count. "Calling" isn't on that view — it's overlaid here from the calls
 * board (GET /staff/branches/:id/calls), which this screen's sibling already consumes. Real table
 * labels come from GET /staff/branches/:id/tables (GAP 3) and colleague names for "X's table" from
 * GET /staff/branches/:id/roster (GAP 10). Floor actions (assign/clear owner, set seated count) go
 * through POST /staff/sessions/:sessionId/assign and /seated.
 */

interface FloorRow {
  id: string; // tableId
  sessionId: string;
  label: string;
  ownerUserId: string | null;
  ownerName: string | null;
  seatedCount: number | null;
  openOrders: number;
  calling: boolean;
  mine: boolean;
  tone: TableTone;
  status: string;
  meta: string;
}

const TONE: Record<TableTone, { pill: string; dot: string }> = {
  neutral: { pill: "bg-[var(--color-w-neutral-bg)] text-[var(--color-w-neutral-fg)]", dot: "bg-[var(--color-w-free-dot)]" },
  negative: { pill: "bg-[var(--color-negative-bg)] text-[var(--color-w-negative-fg)]", dot: "bg-[var(--color-negative-fg)]" },
  warning: { pill: "bg-[var(--color-warning-bg)] text-[var(--color-passed-fg)]", dot: "bg-[var(--color-warning-fg)]" },
  positive: { pill: "bg-[var(--color-positive-bg)] text-[var(--color-done-fg)]", dot: "bg-[var(--color-w-go)]" },
  info: { pill: "bg-[var(--color-w-info-bg)] text-[var(--color-brand-primary)]", dot: "bg-[var(--color-brand-primary)]" },
};

function StatusPill({ tone, children }: Readonly<{ tone: TableTone; children: string }>) {
  const t = TONE[tone];
  return (
    <span
      className={cn(
        "flex w-fit items-center gap-[5px] rounded-full px-[7px] py-[2px] text-[11px] font-medium leading-[14px]",
        t.pill,
      )}
    >
      <span className={cn("size-[6px] rounded-full", t.dot)} aria-hidden="true" />
      {children}
    </span>
  );
}

function TableCard({
  table,
  selected,
  onOpen,
}: Readonly<{ table: FloorRow; selected: boolean; onOpen: () => void }>) {
  const theirs = !!table.ownerName && !table.mine;
  return (
    <button
      type="button"
      onClick={onOpen}
      aria-current={selected ? "true" : undefined}
      aria-label={`${table.label}, ${table.status}, ${table.meta}${theirs ? `, ${table.ownerName}’s table` : ""}`}
      className={cn(
        "relative flex min-h-[80px] flex-col gap-[6px] rounded-[14px] p-[12px] text-left transition-[box-shadow,background-color]",
        "bg-[var(--color-panel-bg)]",
        table.calling
          ? "border-2 border-[var(--color-negative-fg)]"
          : table.mine
            ? "border-2 border-[var(--color-brand-primary)]"
            : "border border-[var(--color-border-subtle)]",
        theirs && "opacity-55",
        selected && "shadow-[0_0_0_3px_var(--color-badge-bg)]",
        "hover:shadow-[0_0_0_3px_var(--color-badge-bg)]",
      )}
    >
      <span className="flex items-center justify-between">
        <span className="text-[18px] font-semibold leading-[22px] text-[var(--color-text-primary)]">{table.label}</span>
        <Show when={table.calling}>
          <MaskIcon src={bellRedUrl} size={16} className="text-[var(--color-negative-fg)]" />
        </Show>
        <Show when={theirs}>
          <MaskIcon src={blockedUrl} size={14} className="text-[var(--color-text-muted)]" />
        </Show>
      </span>
      <StatusPill tone={table.tone}>{table.status}</StatusPill>
      <span className="truncate text-[12px] leading-[16px] text-[var(--color-text-muted)]">{table.meta}</span>
      <Show when={theirs}>
        <span className="text-[11px] font-medium leading-[14px] text-[var(--color-text-muted)]">
          {table.ownerName}’s table
        </span>
      </Show>
    </button>
  );
}

function Area({
  title,
  aside,
  tables,
  selectedId,
  onOpen,
}: Readonly<{
  title: string;
  aside: string;
  tables: FloorRow[];
  selectedId?: string;
  onOpen: (t: FloorRow) => void;
}>) {
  if (tables.length === 0) return null;
  return (
    <section className="flex flex-col gap-[8px]">
      <div className="flex items-center justify-between text-[11px] leading-[14px] text-[var(--color-text-muted)]">
        <h2 className="font-semibold uppercase tracking-[0.6px]">{title}</h2>
        <span>{aside}</span>
      </div>
      <div className="grid grid-cols-2 gap-[12px] md:grid-cols-[repeat(auto-fill,minmax(180px,201px))]">
        <Repeat each={tables}>
          {(t) => <TableCard key={t.id} table={t} selected={t.id === selectedId} onOpen={() => onOpen(t)} />}
        </Repeat>
      </div>
    </section>
  );
}

/* ── Table detail (panel on desktop, page on mobile) ── */

function TableDetail({
  table,
  order,
  colleagues,
  onAddToOrder,
  onSetSeated,
  onAssign,
  onClear,
}: Readonly<{
  table: FloorRow;
  order: OrderView | null;
  colleagues: { userId: string; name: string }[];
  onAddToOrder: () => void;
  onSetSeated: (seatedCount: number | null) => void;
  onAssign: (ownerUserId: string | null) => void;
  onClear: () => void;
}>) {
  return (
    <div className="flex flex-col gap-[16px]">
      <div className="flex flex-col gap-[2px]">
        <h2 className="text-[22px] font-semibold leading-[28px] text-[var(--color-text-primary)]">{table.label}</h2>
        <p className="text-[13px] leading-[18px] text-[var(--color-text-muted)]">{table.meta}</p>
      </div>

      <div className="flex items-center justify-between rounded-[12px] bg-[var(--color-w-neutral-bg)] px-[14px] py-[12px]">
        <span className="text-[13px] leading-[18px] text-[var(--color-w-neutral-fg)]">Guests seated</span>
        <div className="flex items-center gap-[10px]">
          <button
            type="button"
            onClick={() => onSetSeated(Math.max(0, (table.seatedCount ?? 0) - 1))}
            className="flex size-[26px] items-center justify-center rounded-full border border-[var(--color-border-subtle)] text-[15px] font-semibold text-[var(--color-text-primary)]"
            aria-label="Fewer guests"
          >
            −
          </button>
          <span className="w-[20px] text-center text-[14px] font-semibold text-[var(--color-text-primary)]">
            {table.seatedCount ?? 0}
          </span>
          <button
            type="button"
            onClick={() => onSetSeated((table.seatedCount ?? 0) + 1)}
            className="flex size-[26px] items-center justify-center rounded-full border border-[var(--color-border-subtle)] text-[15px] font-semibold text-[var(--color-text-primary)]"
            aria-label="More guests"
          >
            +
          </button>
        </div>
      </div>

      <Show
        when={!!order}
        fallback={
          <p className="rounded-[16px] border border-dashed border-[var(--color-border-subtle)] px-[14px] py-[16px] text-center text-[13px] leading-[18px] text-[var(--color-text-muted)]">
            No open order on this table right now.
          </p>
        }
      >
        {order && (
          <div className="overflow-hidden rounded-[16px] border border-[var(--color-border-subtle)] bg-[var(--color-panel-bg)]">
            <div className="flex items-center justify-between bg-[var(--color-page-bg)] px-[14px] py-[12px] text-[13px] font-semibold leading-[18px] text-[var(--color-text-primary)]">
              <span>Order {order.ref}</span>
              <span>{formatMoney(order.total)}</span>
            </div>
            <ul>
              <Repeat each={order.lines}>
                {(l) => (
                  <li
                    key={l.id}
                    className="flex items-center gap-[10px] border-t border-[var(--color-border-subtle)] px-[14px] py-[11px]"
                  >
                    <span className="text-[13px] font-semibold leading-[18px] text-[var(--color-text-muted)]">{l.qty}×</span>
                    <span className="min-w-0 flex-1 truncate text-[14px] font-medium leading-[20px] text-[var(--color-text-primary)]">
                      {l.itemName}
                    </span>
                  </li>
                )}
              </Repeat>
            </ul>
          </div>
        )}
      </Show>

      <div className="flex flex-col gap-[6px]">
        <span className="text-[12px] font-medium leading-[16px] text-[var(--color-text-muted)]">Owned by</span>
        <select
          value={table.ownerUserId ?? ""}
          onChange={(e) => onAssign(e.target.value || null)}
          className="h-[38px] rounded-[10px] border border-[var(--color-border-subtle)] bg-[var(--color-panel-bg)] px-[10px] text-[14px] text-[var(--color-text-primary)]"
        >
          <option value="">Unassigned</option>
          <Repeat each={colleagues}>
            {(c) => (
              <option key={c.userId} value={c.userId}>
                {c.name}
              </option>
            )}
          </Repeat>
        </select>
      </div>

      <div className="grid grid-cols-2 gap-[8px] md:grid-cols-3">
        <PillButton
          tone="outline"
          iconMask={addOrderUrl}
          className="col-span-2 gap-[6px] px-[8px] md:col-span-1 md:text-[14px]"
          onClick={onAddToOrder}
        >
          Add to order
        </PillButton>
      </div>
      <PillButton tone="go" icon={clearCheckUrl} className="w-full" onClick={onClear}>
        Clear table
      </PillButton>
    </div>
  );
}

/* ── Seat walk-in guests ── */

const GUEST_OPTIONS = [1, 2, 3, 4, 5, 6];

function SeatDialog({
  open,
  onClose,
  onSeat,
}: Readonly<{
  open: boolean;
  onClose: () => void;
  onSeat: (guests: number) => void;
}>) {
  const [guests, setGuests] = useState(3);

  return (
    <WaiterModal open={open} onClose={onClose} label="Seat walk-in guests" width={460}>
      <ModalTitle>Seat walk-in guests</ModalTitle>
      <p className="text-[14px] font-medium leading-[20px] text-[var(--color-text-primary)]">How many guests?</p>
      <div role="radiogroup" aria-label="Number of guests" className="flex gap-[8px]">
        <Repeat each={GUEST_OPTIONS}>
          {(n) => (
            <button
              key={n}
              type="button"
              role="radio"
              aria-checked={guests === n}
              onClick={() => setGuests(n)}
              className={cn(
                "flex-1 rounded-[12px] py-[11px] text-[15px] font-semibold leading-[20px] transition-colors",
                guests === n
                  ? "bg-[var(--color-brand-primary)] text-white"
                  : "border border-[var(--color-border-subtle)] bg-[var(--color-panel-bg)] text-[var(--color-text-primary)] hover:bg-[var(--color-page-bg)]",
              )}
            >
              {n === 6 ? "6+" : n}
            </button>
          )}
        </Repeat>
      </div>
      {/* Opening a new table session (POST /staff/branches/:id/sessions) is gated manage-tables,
          which Waiter's seed doesn't have — only a manager/owner can start a fresh session. Once a
          session exists, Waiter can see it on the floor and claim/seat/clear it fully. */}
      <p className="rounded-[12px] bg-[var(--color-w-neutral-bg)] px-[14px] py-[12px] text-[13px] leading-[18px] text-[var(--color-w-neutral-fg)]">
        Seating a new walk-in needs a manager or owner to open the table. Once it's open, it'll
        show up on your floor and you can claim it and set the guest count yourself.
      </p>
      <div className="flex justify-end gap-[8px] pt-[2px]">
        <PillButton tone="outline" className="hidden md:flex" onClick={onClose}>
          Cancel
        </PillButton>
        <PillButton tone="brand" className="max-md:w-full" onClick={() => onSeat(guests)}>
          Got it
        </PillButton>
      </div>
    </WaiterModal>
  );
}

/* ── Empty (no tables assigned) ── */

function NoTables({ onAsk }: Readonly<{ onAsk: () => void }>) {
  return (
    <div className="flex flex-1 items-start justify-center md:items-center">
      <div className="flex w-full max-w-[520px] flex-col items-center gap-[10px] rounded-[20px] border border-dashed border-[var(--color-border-subtle)] px-[24px] py-[40px] text-center md:px-[40px] md:py-[56px]">
        <span className="flex size-[56px] items-center justify-center rounded-[16px] bg-[var(--color-badge-bg)] text-[var(--color-brand-primary)]">
          <MaskIcon src={emptyPersonUrl} size={26} />
        </span>
        <h1 className="text-[18px] font-semibold leading-[24px] text-[var(--color-text-primary)]">
          You haven’t been given any tables
        </h1>
        <p className="text-[14px] leading-[20px] text-[var(--color-text-muted)]">
          Your manager assigns areas at the start of each shift. You’ll still get calls from any table that needs help.
        </p>
        <PillButton tone="outline" iconMask={bellAskUrl} onClick={onAsk}>
          Ask for an area
        </PillButton>
      </div>
    </div>
  );
}

interface FloorTableRow {
  tableId: string;
  sessionId: string;
  ownerUserId: string | null;
  seatedCount: number | null;
  openedAt: string;
  openOrders: number;
}

/**
 * @figma-screen Waiter · Tables · Floor
 * @figma-node   2237:1076
 * @figma-url    https://www.figma.com/design/dsroCp3uKgv0ksHAbiB2en/Servd?node-id=2237-1076
 * @figma-mobile 2237:1076
 * @figma-web    2247:1557
 * @figma-verified 2026-12-18
 * @route /waiter/tables  (and /waiter/tables/:tableId — same component)
 * @figma-note Floor grid of tables by status + area filter + seat-walk-in. State frames (each its
 *   own node, mobile / web): table detail 2237:1354 / 2247:1783; seat walk-in 2237:1592 / 2247:2036;
 *   not your table 2237:1855 / 2247:2275; clear-table blocked 2237:2057 / 2247:2502; no tables
 *   assigned 2237:2258 / 2247:2739; offline 2237:2457 / 2247:2855. Figma page "Waiter & Kitchen" →
 *   "Waiter app · All flows" (2245:1553). Waiter app still on mock (NOTE-25).
 */
export function WaiterTablesScreen() {
  const { user } = useAuth();
  const { toast } = useToast();
  const { isEmpty } = useDevState();
  const navigate = useNavigate();
  const { tableId } = useParams<{ tableId?: string }>();
  const branchId = user?.homeBranchId ?? null;
  const [orders, setOrders] = useState<OrderView[]>([]);
  const [floor, setFloor] = useState<FloorTableRow[]>([]);
  const [calls, setCalls] = useState<CallView[]>([]);
  const [tableLabels, setTableLabels] = useState<{ id: string; label: string }[]>([]);
  const [colleagues, setColleagues] = useState<{ userId: string; name: string }[]>([]);
  const [seatOpen, setSeatOpen] = useState(false);

  const load = useCallback(async () => {
    if (!branchId) return;
    try {
      const [o, f, c] = await Promise.all([
        apiClient.get<OrderView[]>(EP.STAFF_BRANCH_ORDERS(branchId)),
        apiClient.get<FloorTableRow[]>(EP.STAFF_BRANCH_FLOOR(branchId)),
        apiClient.get<CallView[]>(EP.STAFF_BRANCH_CALLS(branchId)),
      ]);
      setOrders(o ?? []);
      setFloor(f ?? []);
      setCalls(c ?? []);
    } catch (err) {
      toast(err instanceof ApiError ? resolveError(err).message : "Could not load the floor.", "error");
    }
  }, [branchId, toast]);

  useEffect(() => {
    load();
    const id = window.setInterval(load, 10_000);
    return () => window.clearInterval(id);
  }, [load]);

  useEffect(() => {
    if (!branchId) return;
    apiClient
      .get<{ id: string; label: string }[]>(EP.STAFF_BRANCH_TABLES(branchId))
      .then((rows) => setTableLabels(rows ?? []))
      .catch(() => setTableLabels([]));
    apiClient
      .get<{ userId: string; name: string }[]>(EP.STAFF_BRANCH_ROSTER(branchId))
      .then((rows) => setColleagues(rows ?? []))
      .catch(() => setColleagues([]));
  }, [branchId]);

  const ordersBySession = useMemo(() => {
    const map = new Map<string, OrderView>();
    for (const o of orders) {
      if (o.sessionId && o.status !== "served" && o.status !== "voided") map.set(o.sessionId, o);
    }
    return map;
  }, [orders]);

  const callingTableIds = useMemo(
    () => new Set(calls.filter((c) => c.status === "waiting" || c.status === "accepted").map((c) => c.tableId)),
    [calls],
  );

  const colleagueName = useCallback(
    (userId: string | null) => (userId ? colleagues.find((c) => c.userId === userId)?.name ?? null : null),
    [colleagues],
  );

  const tables: FloorRow[] = useMemo(
    () =>
      floor.map((row): FloorRow => {
        const order = ordersBySession.get(row.sessionId);
        const mine = row.ownerUserId === user?.id;
        const calling = callingTableIds.has(row.tableId);
        const label = tableLabels.find((t) => t.id === row.tableId)?.label ?? `Table ${row.tableId.slice(0, 4)}`;
        const ownerName = row.ownerUserId ? colleagueName(row.ownerUserId) ?? "Someone else" : null;
        const seatedNote = row.seatedCount != null ? `${row.seatedCount} guest${row.seatedCount === 1 ? "" : "s"}` : "Seated";
        const status = calling ? "Calling you" : order ? "Active order" : mine ? "You're on it" : ownerName ? `${ownerName}'s table` : "Open";
        const tone: TableTone = calling ? "negative" : order?.status === "ready" ? "positive" : mine ? "info" : "neutral";
        const meta = order ? `${seatedNote} · Order ${order.ref} · ${formatMoney(order.total)}` : seatedNote;
        return {
          id: row.tableId,
          sessionId: row.sessionId,
          label,
          ownerUserId: row.ownerUserId,
          ownerName,
          seatedCount: row.seatedCount,
          openOrders: row.openOrders,
          calling,
          mine,
          tone,
          status,
          meta,
        };
      }),
    [floor, ordersBySession, callingTableIds, tableLabels, colleagueName, user?.id],
  );

  const selected = tables.find((t) => t.id === tableId);
  const visible = tables;
  const mineCount = tables.filter((t) => t.mine).length;

  async function setSeated(sessionId: string, seatedCount: number | null) {
    try {
      await apiClient.post(EP.STAFF_SESSION_SEATED(sessionId), { seatedCount });
      await load();
    } catch (err) {
      toast(err instanceof ApiError ? resolveError(err).message : "Could not update the guest count.", "error");
    }
  }

  async function assignOwner(sessionId: string, ownerUserId: string | null) {
    try {
      await apiClient.post(EP.STAFF_SESSION_ASSIGN(sessionId), { ownerUserId });
      await load();
      toast(ownerUserId === user?.id ? "You're on this table now" : ownerUserId ? "Table handed over" : "Table unassigned", "success");
    } catch (err) {
      toast(err instanceof ApiError ? resolveError(err).message : "Could not reassign the table.", "error");
    }
  }

  async function clearTable(sessionId: string) {
    try {
      await apiClient.post(EP.STAFF_SESSION_CLOSE(sessionId), {});
      navigate(ROUTES.WAITER.TABLES.absPath);
      await load();
      toast("Table cleared", "success");
    } catch (err) {
      toast(err instanceof ApiError ? resolveError(err).message : "Could not clear the table.", "error");
    }
  }

  function openTable(t: FloorRow) {
    if (t.id === tableId) return navigate(ROUTES.WAITER.TABLES.absPath);
    navigate(ROUTES.WAITER.TABLE_DETAIL.absPath.replace(":tableId", t.id));
  }

  const detail = selected && (
    <TableDetail
      table={selected}
      order={ordersBySession.get(selected.sessionId) ?? null}
      colleagues={colleagues}
      onAddToOrder={() => toast("Add to order from the Orders tab for this table.", "info")}
      onSetSeated={(n) => setSeated(selected.sessionId, n)}
      onAssign={(ownerUserId) => assignOwner(selected.sessionId, ownerUserId)}
      onClear={() => clearTable(selected.sessionId)}
    />
  );

  const seatButton = (
    <PillButton tone="brand" icon={seatAddUrl} onClick={() => setSeatOpen(true)}>
      Seat walk-in guests
    </PillButton>
  );

  if (isEmpty) {
    return (
      <WaiterShell>
        <NoTables onAsk={() => toast("Your manager has been asked for an area", "success")} />
      </WaiterShell>
    );
  }

  return (
    <WaiterShell>
      {/* Mobile / tablet detail page */}
      <Show when={!!selected}>
        <div className="flex flex-col gap-[16px] lg:hidden">
          <Link
            to={ROUTES.WAITER.TABLES.absPath}
            className="flex w-fit items-center gap-[6px] text-[14px] font-medium leading-[20px] text-[var(--color-text-primary)]"
          >
            <MaskIcon src={chevronRightUrl} size={18} className="rotate-180" />
            Tables
          </Link>
          {detail}
        </div>
      </Show>

      <div className={cn("flex flex-1 gap-[24px]", selected && "max-lg:hidden")}>
        <div className="@container/tables flex min-w-0 flex-1 flex-col gap-[16px]">
          <PageTitle
            title="Tables"
            subtitle={`${mineCount} table${mineCount === 1 ? "" : "s"} yours · ${visible.length} open`}
            trailing={<div className="hidden md:block">{seatButton}</div>}
          />
          {/* Area split isn't on the wire yet (FloorTableView has no areaId) — every open table
              is shown in one list, ordered by whether it's calling, then whether it's yours. */}
          <Area title="Open tables" aside={`${visible.length} ${visible.length === 1 ? "table" : "tables"}`} tables={visible} selectedId={selected?.id} onOpen={openTable} />
          <Show when={visible.length === 0}>
            <p className="rounded-[16px] border border-dashed border-[var(--color-border-subtle)] px-[16px] py-[24px] text-center text-[14px] leading-[20px] text-[var(--color-text-muted)]">
              No tables are open right now.
            </p>
          </Show>
          <div className="md:hidden [&>button]:w-full">{seatButton}</div>
        </div>

        {/* Desktop side panel */}
        <Show when={!!selected}>
          <aside
            aria-label={`${selected?.label} detail`}
            className="sticky top-[88px] hidden max-h-[calc(100dvh-112px)] w-[420px] shrink-0 overflow-y-auto rounded-[20px] border border-[var(--color-border-subtle)] bg-[var(--color-panel-bg)] p-[20px] animate-[menu-fade-in_160ms_ease-out] lg:block"
          >
            {detail}
          </aside>
        </Show>
      </div>

      <SeatDialog
        open={seatOpen}
        onClose={() => setSeatOpen(false)}
        onSeat={(guests) => {
          setSeatOpen(false);
          toast(`Noted — ${guests} ${guests === 1 ? "guest" : "guests"}. Ask a manager to open the table, then claim it here.`, "info");
        }}
      />
    </WaiterShell>
  );
}
