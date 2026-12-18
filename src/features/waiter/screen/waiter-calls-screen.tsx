import { useEffect, useMemo, useState } from "react";
import { Repeat, Show } from "meemaw";
import { cn } from "@shared/utils/cn";
import { useToast } from "@shared/context/toast-context";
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
import { CALLS, DONE_TODAY, type WaiterCall } from "../mocks/waiter-mock";
import {
  FilterChips,
  PageTitle,
  PillButton,
  SectionLabel,
  TableTile,
  TodaySummary,
} from "./parts/waiter-ui";
import { useNow } from "./parts/use-now";

/* Waiter · Calls (Figma 6006:2739 web, 6006:2581 mobile, 6006:2622 order more). */

type Filter = "waiting" | "mine" | "done";

interface LiveCall extends WaiterCall {
  /** Epoch ms the timer counts from. */
  since: number;
}

function clock(sec: number) {
  const m = Math.floor(sec / 60);
  return `${m}:${String(sec % 60).padStart(2, "0")}`;
}

function TimerPill({ call, sec }: Readonly<{ call: LiveCall; sec: number }>) {
  if (call.state === "done") return null;
  const mine = call.state === "mine";
  const late = !mine && sec >= 120;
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
  call: LiveCall;
  sec: number;
  selected: boolean;
  onOpen: () => void;
  onAccept: () => void;
  onDone: () => void;
  onPass: () => void;
  onHelp: () => void;
}>) {
  const mine = call.state === "mine";
  const done = call.state === "done";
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
          aria-label={`Open ${call.tileLabel} ${call.tileNumber} · ${call.title}`}
          className="absolute inset-0 rounded-[14px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-border-focus)]"
        />
      </Show>
      <div className="pointer-events-none relative flex items-start gap-[12px]">
        <TableTile label={call.tileLabel} number={call.tileNumber} tone={mine ? "brand" : done ? "positive" : "warning"} />
        <div className="flex min-w-0 flex-1 flex-col gap-[2px]">
          <h3 className="text-[16px] font-semibold leading-[22px] text-[var(--color-text-primary)]">{call.title}</h3>
          <p className="text-[13px] leading-[18px] text-[var(--color-text-muted)]">{call.where}</p>
        </div>
        <TimerPill call={call} sec={sec} />
        <Show when={done}>
          <span className="shrink-0 text-[12px] font-medium leading-[16px] text-[var(--color-done-fg)]">
            Done in {clock(call.elapsed)}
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
      <p className="text-[13px] leading-[18px]">Guest sees “Tunde is on the way”</p>
    </div>
  );
}

function WhereCard({ call }: Readonly<{ call: LiveCall }>) {
  return (
    <section className="flex flex-col gap-[12px] rounded-[16px] border border-[var(--color-border-subtle)] bg-[var(--color-panel-bg)] p-[16px]">
      <div className="flex items-baseline justify-between gap-[8px]">
        <h3 className="text-[15px] font-semibold leading-[20px] text-[var(--color-text-primary)]">{call.area}</h3>
        <span className="truncate text-[13px] leading-[18px] text-[var(--color-text-muted)]">{call.spot}</span>
      </div>
      <ul aria-label={`${call.area} floor plan`} className="grid grid-cols-4 gap-[8px] @[400px]/panel:flex @[400px]/panel:flex-wrap">
        <Repeat each={call.floor ?? []}>
          {(t) => {
            const here = t === call.table;
            return (
              <li
                key={t}
                aria-current={here ? "true" : undefined}
                className={cn(
                  "flex h-[48px] items-center justify-center rounded-[10px] text-[13px] leading-[18px] @[400px]/panel:w-[70px]",
                  here
                    ? "border-2 border-[var(--color-brand-primary)] bg-[var(--color-badge-bg)] font-semibold text-[var(--color-brand-primary)]"
                    : "bg-[var(--color-kbd-bg)] font-medium text-[var(--color-text-muted)]",
                )}
              >
                {t}
              </li>
            );
          }}
        </Repeat>
      </ul>
    </section>
  );
}

function RequestCard({ call, onOrder }: Readonly<{ call: LiveCall; onOrder: () => void }>) {
  return (
    <section className="flex flex-col gap-[10px] rounded-[16px] border border-[var(--color-border-subtle)] bg-[var(--color-panel-bg)] p-[16px]">
      <Show when={!!call.note}>
        <p className="text-[12px] font-medium leading-[16px] text-[var(--color-text-muted)]">Guest note</p>
        <p className="text-[15px] leading-[22px] text-[var(--color-text-primary)]">{call.note}</p>
        <span className="h-px bg-[var(--color-border-subtle)]" aria-hidden="true" />
      </Show>
      <Show
        when={!!call.order}
        fallback={<p className="text-[13px] leading-[18px] text-[var(--color-text-muted)]">No open order on this table yet</p>}
      >
        <button type="button" onClick={onOrder} className="flex items-center gap-[8px] text-left">
          <span className="flex min-w-0 flex-1 flex-col">
            <span className="text-[14px] font-semibold leading-[20px] text-[var(--color-text-primary)]">
              Open order · {call.order?.code}
            </span>
            <span className="text-[13px] leading-[18px] text-[var(--color-text-muted)]">{call.order?.meta}</span>
          </span>
          <MaskIcon src={chevronRightUrl} size={18} className="text-[var(--color-text-muted)]" />
        </button>
      </Show>
    </section>
  );
}

function CallDetail({
  call,
  sec,
  onDone,
  onAdd,
  onHelp,
  onOrder,
}: Readonly<{
  call: LiveCall;
  sec: number;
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
            <RequestCard call={call} onOrder={onOrder} />
          </div>
        </div>
        <WhereCard call={call} />
        <div className="@[560px]/panel:hidden">
          <RequestCard call={call} onOrder={onOrder} />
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

export function WaiterCallsScreen() {
  const { toast } = useToast();
  const now = useNow();
  const isLg = useIsLg();
  const [filter, setFilter] = useState<Filter>("waiting");
  const [calls, setCalls] = useState<LiveCall[]>(() => {
    const t = Date.now();
    return CALLS.map((c) => ({ ...c, since: t - c.elapsed * 1000 }));
  });
  const [selectedId, setSelectedId] = useState<string | null>(CALLS.find((c) => c.state === "mine")?.id ?? null);
  const [pageOpen, setPageOpen] = useState(false);

  const secOf = (c: LiveCall) => Math.max(0, Math.floor((now - c.since) / 1000));
  const mine = calls.filter((c) => c.state === "mine");
  const waiting = calls.filter((c) => c.state === "waiting");
  const done = calls.filter((c) => c.state === "done");
  const doneCount = DONE_TODAY + done.length - CALLS.filter((c) => c.state === "done").length;
  const selected = useMemo(
    () => calls.find((c) => c.id === selectedId && c.state === "mine") ?? mine[0] ?? null,
    [calls, selectedId, mine],
  );

  function update(id: string, patch: Partial<LiveCall>) {
    setCalls((prev) => prev.map((c) => (c.id === id ? { ...c, ...patch } : c)));
  }
  function accept(c: LiveCall) {
    update(c.id, { state: "mine", since: Date.now() });
    setSelectedId(c.id);
    toast(`You’re on ${c.tileLabel.toLowerCase()} ${c.tileNumber}. The guest has been told.`, "success");
  }
  function markDone(c: LiveCall) {
    update(c.id, { state: "done", elapsed: secOf(c) });
    setPageOpen(false);
    toast(`${c.tileLabel} ${c.tileNumber} call marked as done`, "success");
  }
  function pass(c: LiveCall) {
    setCalls((prev) => prev.filter((x) => x.id !== c.id));
    toast(`Passed ${c.tileLabel.toLowerCase()} ${c.tileNumber} to Amaka`, "info");
  }
  const help = (c: LiveCall) => toast(`Help requested for ${c.tileLabel.toLowerCase()} ${c.tileNumber}`, "info");
  const addToOrder = (c: LiveCall) => toast(`Adding to ${c.order?.code ?? "a new order"}`, "info");
  const openOrder = (c: LiveCall) => toast(`${c.order?.code} · ${c.order?.meta}`, "info");
  function open(c: LiveCall) {
    setSelectedId(c.id);
    if (!isLg) setPageOpen(true);
  }

  const waitingCount = waiting.length;
  const card = (c: LiveCall) => (
    <CallCard
      key={c.id}
      call={c}
      sec={secOf(c)}
      selected={selected?.id === c.id}
      onOpen={() => open(c)}
      onAccept={() => accept(c)}
      onDone={() => markDone(c)}
      onPass={() => pass(c)}
      onHelp={() => help(c)}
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
                : `${waitingCount} ${waitingCount === 1 ? "table is" : "tables are"} waiting on your floor`
            }
          />
          <FilterChips
            label="Filter calls"
            value={filter}
            onChange={setFilter}
            items={[
              { value: "waiting", label: "Waiting", count: waitingCount },
              { value: "mine", label: "Mine", count: mine.length },
              { value: "done", label: "Done", count: doneCount },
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
              { value: String(doneCount), label: "answered today" },
              { value: "1m 08s", label: "avg response" },
              { value: "0", label: "missed" },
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
                  {selected.tileLabel} {selected.tileNumber} · {selected.title}
                </h2>
                <div className="overflow-y-auto px-[16px] pb-[24px] pt-[20px]">
                  <CallDetail
                    call={selected}
                    sec={secOf(selected)}
                    onDone={() => markDone(selected)}
                    onAdd={() => addToOrder(selected)}
                    onHelp={() => help(selected)}
                    onOrder={() => openOrder(selected)}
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
            aria-label={`${selected.tileLabel} ${selected.tileNumber} · ${selected.title}`}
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
                {selected.tileLabel} {selected.tileNumber} · {selected.title}
              </h2>
            </div>
            <div className="flex-1 overflow-y-auto px-[16px] pb-[max(24px,env(safe-area-inset-bottom))] pt-[20px]">
              <div className="mx-auto max-w-[560px]">
                <CallDetail
                  call={selected}
                  sec={secOf(selected)}
                  onDone={() => markDone(selected)}
                  onAdd={() => addToOrder(selected)}
                  onHelp={() => help(selected)}
                  onOrder={() => openOrder(selected)}
                />
              </div>
            </div>
          </div>
        )}
      </Show>
    </WaiterShell>
  );
}
