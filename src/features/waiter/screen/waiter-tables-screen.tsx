import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Repeat, Show } from "meemaw";
import { cn } from "@shared/utils/cn";
import { ROUTES } from "@shared/constants/routes";
import { useToast } from "@shared/context/toast-context";
import { useDevState } from "@shared/hooks/use-dev-state";
import { MaskIcon } from "@features/owner/layout/owner-nav";
import {
  addOrderUrl,
  bellAskUrl,
  bellRedUrl,
  blockedUrl,
  chevronRightUrl,
  clearCheckUrl,
  clockInfoUrl,
  emptyPersonUrl,
  handOverUrl,
  moveUrl,
  seatAddUrl,
} from "@ui/assets/waiter";
import { WaiterShell } from "../layout/waiter-shell";
import { TABLES, TABLE_DETAILS, type FloorTable, type TableTone } from "../mocks/waiter-mock";
import { FilterChips, ModalTitle, PageTitle, PillButton, WaiterModal } from "./parts/waiter-ui";

/*
 * Waiter · Tables (Figma 6006:3685 web, 6006:2943 mobile), table detail (6006:3946 side panel,
 * 6006:3061 mobile page), seat walk-in (6006:3985 dialog, 6006:3153 sheet), empty (6006:4421, 6006:3229).
 */

type Filter = "all" | "main" | "terrace" | "needs";

const TONE: Record<TableTone, { pill: string; dot: string }> = {
  neutral: { pill: "bg-[var(--color-w-neutral-bg)] text-[var(--color-w-neutral-fg)]", dot: "bg-[var(--color-w-free-dot)]" },
  negative: { pill: "bg-[var(--color-negative-bg)] text-[var(--color-w-negative-fg)]", dot: "bg-[var(--color-negative-fg)]" },
  warning: { pill: "bg-[var(--color-warning-bg)] text-[var(--color-passed-fg)]", dot: "bg-[var(--color-warning-fg)]" },
  positive: { pill: "bg-[var(--color-positive-bg)] text-[var(--color-done-fg)]", dot: "bg-[var(--color-w-go)]" },
  info: { pill: "bg-[var(--color-w-info-bg)] text-[var(--color-brand-primary)]", dot: "bg-[var(--color-brand-primary)]" },
};

const LEGEND = [
  { label: "Free", dot: "bg-[var(--color-w-free-dot)]" },
  { label: "Seated", dot: "bg-[var(--color-brand-primary)]" },
  { label: "Cooking", dot: "bg-[var(--color-warning-fg)]" },
  { label: "Food ready", dot: "bg-[var(--color-w-go)]" },
  { label: "Calling", dot: "bg-[var(--color-negative-fg)]" },
];

const needsYou = (t: FloorTable) => !t.owner && (!!t.calling || t.status === "Food ready");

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
}: Readonly<{ table: FloorTable; selected: boolean; onOpen: () => void }>) {
  const theirs = !!table.owner;
  return (
    <button
      type="button"
      onClick={onOpen}
      aria-current={selected ? "true" : undefined}
      aria-label={`${table.label}, ${table.status}, ${table.meta}${theirs ? `, ${table.owner}’s table` : ""}`}
      className={cn(
        "relative flex min-h-[80px] flex-col gap-[6px] rounded-[14px] p-[12px] text-left transition-[box-shadow,background-color]",
        table.free ? "bg-[var(--color-page-bg)]" : "bg-[var(--color-panel-bg)]",
        table.calling
          ? "border-2 border-[var(--color-negative-fg)]"
          : table.onIt
            ? "border-2 border-[var(--color-brand-primary)]"
            : "border border-[var(--color-border-subtle)]",
        theirs && "opacity-55",
        selected && "shadow-[0_0_0_3px_var(--color-badge-bg)]",
        "hover:shadow-[0_0_0_3px_var(--color-badge-bg)]",
      )}
    >
      <span className="flex items-center justify-between">
        <span className="text-[18px] font-semibold leading-[22px] text-[var(--color-text-primary)]">{table.label}</span>
        <Show when={!!table.calling}>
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
          {table.owner}’s table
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
  tables: FloorTable[];
  selectedId?: string;
  onOpen: (t: FloorTable) => void;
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
  callDone,
  onCallDone,
  onClear,
  onAction,
}: Readonly<{
  table: FloorTable;
  callDone: boolean;
  onCallDone: () => void;
  onClear: () => void;
  onAction: (label: string) => void;
}>) {
  const d = TABLE_DETAILS[table.id];
  const theirs = !!table.owner;
  const banner = !callDone ? d?.banner : undefined;
  return (
    <div className="flex flex-col gap-[16px]">
      <div className="flex flex-col gap-[2px]">
        <h2 className="text-[22px] font-semibold leading-[28px] text-[var(--color-text-primary)]">
          {d?.title ?? `Table ${table.label.slice(1)}`}
        </h2>
        <p className="text-[13px] leading-[18px] text-[var(--color-text-muted)]">{d?.sub ?? table.meta}</p>
      </div>

      <Show when={!!banner}>
        <div className="flex gap-[10px] rounded-[12px] bg-[var(--color-w-info-bg)] px-[14px] py-[12px] text-[var(--color-brand-primary)]">
          <MaskIcon src={clockInfoUrl} size={18} className="mt-px" />
          <div className="flex min-w-0 flex-1 flex-col items-start gap-[2px]">
            <p className="text-[14px] font-semibold leading-[20px]">{banner?.title}</p>
            <p className="text-[13px] leading-[18px]">{banner?.quote}</p>
            <button type="button" onClick={onCallDone} className="text-[13px] font-semibold leading-[18px] hover:underline">
              Mark call as done
            </button>
          </div>
        </div>
      </Show>

      <Show when={theirs}>
        <p className="rounded-[12px] bg-[var(--color-w-neutral-bg)] px-[14px] py-[12px] text-[13px] leading-[18px] text-[var(--color-w-neutral-fg)]">
          This is {table.owner}’s table. Ask {table.owner} or your manager to hand it over before you serve it.
        </p>
      </Show>

      <Show when={!!d?.order}>
        <div className="overflow-hidden rounded-[16px] border border-[var(--color-border-subtle)] bg-[var(--color-panel-bg)]">
          <div className="flex items-center justify-between bg-[var(--color-page-bg)] px-[14px] py-[12px] text-[13px] font-semibold leading-[18px] text-[var(--color-text-primary)]">
            <span>{d?.order?.head}</span>
            <span>{d?.order?.total}</span>
          </div>
          <ul>
            <Repeat each={d?.order?.lines ?? []}>
              {(l) => (
                <li
                  key={l.name}
                  className="flex items-center gap-[10px] border-t border-[var(--color-border-subtle)] px-[14px] py-[11px]"
                >
                  <span className="text-[13px] font-semibold leading-[18px] text-[var(--color-text-muted)]">{l.qty}×</span>
                  <span className="min-w-0 flex-1 truncate text-[14px] font-medium leading-[20px] text-[var(--color-text-primary)]">
                    {l.name}
                  </span>
                  <span
                    className={cn(
                      "shrink-0 text-[12px] font-medium leading-[16px]",
                      l.tone === "cooking" ? "text-[var(--color-passed-fg)]" : "text-[var(--color-done-fg)]",
                    )}
                  >
                    {l.status}
                  </span>
                </li>
              )}
            </Repeat>
          </ul>
        </div>
      </Show>

      <Show when={!theirs}>
        <div className="grid grid-cols-2 gap-[8px] md:grid-cols-3">
          <PillButton
            tone="outline"
            iconMask={addOrderUrl}
            className="col-span-2 gap-[6px] px-[8px] md:col-span-1 md:text-[14px]"
            onClick={() => onAction("Add to order")}
          >
            Add to order
          </PillButton>
          <PillButton tone="outline" iconMask={moveUrl} className="gap-[6px] px-[8px] md:text-[14px]" onClick={() => onAction("Move table")}>
            Move table
          </PillButton>
          <PillButton tone="outline" iconMask={handOverUrl} className="gap-[6px] px-[8px] md:text-[14px]" onClick={() => onAction("Hand over")}>
            Hand over
          </PillButton>
        </div>
        <PillButton tone="go" icon={clearCheckUrl} className="w-full" onClick={onClear}>
          Clear table
        </PillButton>
      </Show>
    </div>
  );
}

/* ── Seat walk-in guests ── */

const GUEST_OPTIONS = [1, 2, 3, 4, 5, 6];

function SeatDialog({
  open,
  onClose,
  tables,
  initialTableId,
  onSeat,
}: Readonly<{
  open: boolean;
  onClose: () => void;
  tables: FloorTable[];
  initialTableId?: string;
  onSeat: (t: FloorTable, guests: number) => void;
}>) {
  const [guests, setGuests] = useState(3);
  const fits = useMemo(() => tables.filter((t) => t.free && !t.owner && t.seats >= guests), [tables, guests]);
  const [pick, setPick] = useState<string | undefined>(initialTableId);
  const chosen = fits.find((t) => t.id === pick) ?? fits[0];

  useEffect(() => {
    if (open) setPick(initialTableId);
  }, [open, initialTableId]);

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
      <p className="text-[14px] font-medium leading-[20px] text-[var(--color-text-primary)]">
        Your free tables that fit {guests === 6 ? "6+" : guests}
      </p>
      <Show
        when={fits.length > 0}
        fallback={
          <p className="rounded-[12px] bg-[var(--color-w-neutral-bg)] px-[14px] py-[12px] text-[13px] leading-[18px] text-[var(--color-w-neutral-fg)]">
            None of your free tables seat {guests === 6 ? "6 or more" : guests}. Ask your manager to join tables.
          </p>
        }
      >
        <div role="radiogroup" aria-label="Free table" className="grid grid-cols-2 gap-[8px]">
          <Repeat each={fits}>
            {(t) => {
              const on = chosen?.id === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  onClick={() => setPick(t.id)}
                  className={cn(
                    "flex flex-col rounded-[12px] px-[14px] py-[12px] text-left transition-colors",
                    on
                      ? "border-2 border-[var(--color-brand-primary)] bg-[var(--color-badge-bg)] px-[13px] py-[11px]"
                      : "border border-[var(--color-border-subtle)] bg-[var(--color-panel-bg)] hover:bg-[var(--color-page-bg)]",
                  )}
                >
                  <span className="text-[16px] font-semibold leading-[22px] text-[var(--color-text-primary)]">{t.label}</span>
                  <span className="text-[12px] leading-[16px] text-[var(--color-text-muted)]">
                    {t.area === "main" ? "Main hall" : "Terrace"} · {t.seats} seats
                  </span>
                </button>
              );
            }}
          </Repeat>
        </div>
      </Show>
      <div className="flex justify-end gap-[8px] pt-[2px]">
        <PillButton tone="outline" className="hidden md:flex" onClick={onClose}>
          Cancel
        </PillButton>
        <PillButton
          tone="brand"
          className={cn("max-md:w-full", !chosen && "pointer-events-none opacity-50")}
          onClick={() => chosen && onSeat(chosen, guests)}
        >
          {chosen ? `Seat ${guests} ${guests === 1 ? "guest" : "guests"} at ${chosen.label}` : "No table fits"}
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

export function WaiterTablesScreen() {
  const { toast } = useToast();
  const { isEmpty } = useDevState();
  const navigate = useNavigate();
  const { tableId } = useParams<{ tableId?: string }>();
  const [filter, setFilter] = useState<Filter>("all");
  const [tables, setTables] = useState(TABLES);
  const [doneCalls, setDoneCalls] = useState<string[]>([]);
  const [seatOpen, setSeatOpen] = useState(false);
  const [seatTableId, setSeatTableId] = useState<string>();

  const selected = tables.find((t) => t.id === tableId);
  const needs = tables.filter(needsYou);
  const visible = tables.filter((t) =>
    filter === "main" ? t.area === "main" : filter === "terrace" ? t.area === "terrace" : filter === "needs" ? needsYou(t) : true,
  );
  const main = visible.filter((t) => t.area === "main");
  const terrace = visible.filter((t) => t.area === "terrace");
  const mineCount = tables.filter((t) => !t.owner).length;

  function openTable(t: FloorTable) {
    if (t.free) {
      setSeatTableId(t.id);
      setSeatOpen(true);
      return;
    }
    if (t.id === tableId) return navigate(ROUTES.WAITER.TABLES.absPath);
    navigate(ROUTES.WAITER.TABLE_DETAIL.absPath.replace(":tableId", t.id));
  }
  const close = () => navigate(ROUTES.WAITER.TABLES.absPath);

  function seat(t: FloorTable, guests: number) {
    setTables((prev) =>
      prev.map((x) =>
        x.id === t.id
          ? { ...x, free: false, status: "Seated", tone: "info", meta: `${guests} ${guests === 1 ? "guest" : "guests"} · just seated`, guests }
          : x,
      ),
    );
    setSeatOpen(false);
    toast(`${guests} ${guests === 1 ? "guest" : "guests"} seated at ${t.label}`, "success");
  }
  function clear(t: FloorTable) {
    setTables((prev) =>
      prev.map((x) =>
        x.id === t.id
          ? { ...x, free: true, calling: false, onIt: false, status: "Free", tone: "neutral", meta: `${x.seats} seats`, guests: undefined }
          : x,
      ),
    );
    toast(`${t.label} cleared and free for new guests`, "success");
    close();
  }
  function callDone(t: FloorTable) {
    setDoneCalls((p) => [...p, t.id]);
    setTables((prev) =>
      prev.map((x) =>
        x.id === t.id && (x.calling || x.onIt)
          ? { ...x, calling: false, onIt: false, status: "Seated", tone: "info", meta: `${x.guests ?? x.seats} guests` }
          : x,
      ),
    );
    toast(`${t.label} call marked as done`, "success");
  }

  const detail = selected && (
    <TableDetail
      table={selected}
      callDone={doneCalls.includes(selected.id)}
      onCallDone={() => callDone(selected)}
      onClear={() => clear(selected)}
      onAction={(label) => toast(`${label} · ${selected.label}`, "info")}
    />
  );

  const seatButton = (
    <PillButton tone="brand" icon={seatAddUrl} onClick={() => { setSeatTableId(undefined); setSeatOpen(true); }}>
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
            subtitle={`Main hall & Terrace · ${mineCount} yours`}
            trailing={<div className="hidden md:block">{seatButton}</div>}
          />
          <div className="flex flex-col gap-[12px] @[760px]/tables:flex-row @[760px]/tables:items-center @[760px]/tables:justify-between">
            <FilterChips
              label="Filter tables"
              value={filter}
              onChange={setFilter}
              items={[
                { value: "all", label: "All" },
                { value: "main", label: "Main hall" },
                { value: "terrace", label: "Terrace" },
                { value: "needs", label: `Needs you · ${needs.length}` },
              ]}
            />
            <ul aria-label="Legend" className="flex flex-wrap gap-x-[12px] gap-y-[4px]">
              <Repeat each={LEGEND}>
                {(l) => (
                  <li key={l.label} className="flex items-center gap-[5px] text-[12px] leading-[16px] text-[var(--color-text-muted)]">
                    <span className={cn("size-[8px] rounded-full", l.dot)} aria-hidden="true" />
                    {l.label}
                  </li>
                )}
              </Repeat>
            </ul>
          </div>
          <Area
            title="Main hall"
            aside={`${main.length} ${main.length === 1 ? "table" : "tables"}`}
            tables={main}
            selectedId={selected?.id}
            onOpen={openTable}
          />
          <Area
            title="Terrace"
            aside={`${terrace.length} tables · ${terrace.filter((t) => t.owner).length} Blessing’s`}
            tables={terrace}
            selectedId={selected?.id}
            onOpen={openTable}
          />
          <Show when={visible.length === 0}>
            <p className="rounded-[16px] border border-dashed border-[var(--color-border-subtle)] px-[16px] py-[24px] text-center text-[14px] leading-[20px] text-[var(--color-text-muted)]">
              Nothing needs you right now.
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
        tables={tables}
        initialTableId={seatTableId}
        onSeat={seat}
      />
    </WaiterShell>
  );
}
