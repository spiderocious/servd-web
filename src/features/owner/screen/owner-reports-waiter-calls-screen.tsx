import { useCallback, useEffect, useMemo, useState } from "react";
import { Show } from "meemaw";
import { useToast } from "@shared/context/toast-context";
import { cn } from "@shared/utils/cn";
import { apiClient } from "@shared/services/api-client";
import { EP } from "@shared/constants/endpoints";
import { ApiError } from "@shared/types/api-error";
import { resolveError } from "@shared/api/codes";
import type { ReportRange, WaiterCallsBreakdown, WaiterCallsView } from "../types/reports";
import { OwnerShell } from "../layout/owner-shell";
import reportsMock from "../mocks/reports.json";
import {
  ActivityList,
  DetailLines,
  Drawer,
  GhostPill,
  ListRow,
  PrimaryPill,
  ReportPage,
  StatusPill,
  type PillTone,
} from "./parts/report-ui";

const RANGES: { value: ReportRange; label: string }[] = [
  { value: "today", label: "Today" },
  { value: "7d", label: "Last 7 days" },
  { value: "30d", label: "Last 30 days" },
  { value: "90d", label: "Last 90 days" },
  { value: "mtd", label: "Month to date" },
];

/* Waiter calls — Figma 4001:27964; selected request — Figma 4001:28284 */

const data = reportsMock.waiterCalls;
type Request = (typeof data.requests)[number] & { slow?: boolean };
type Filter = "all" | "missed" | "slow";

const REQUESTS = data.requests as Request[];

const STATUS: Record<string, { tone: PillTone; label: string }> = {
  progress: { tone: "progress", label: "In progress" },
  done: { tone: "done", label: "Done" },
  passed: { tone: "passed", label: "Passed on" },
};

const EVENT_COLOR: Record<string, string> = {
  green: "var(--color-done-fg)",
  brand: "var(--color-brand-primary)",
  amber: "var(--color-passed-fg)",
  grey: "var(--color-text-muted)",
};

const statusPill = (r: Request) => (
  <StatusPill tone={STATUS[r.status].tone} label={STATUS[r.status].label} size={12} />
);

function Card({ children, className }: Readonly<{ children: React.ReactNode; className?: string }>) {
  return (
    <section
      className={cn(
        "flex min-w-0 flex-col rounded-[16px] border border-[var(--color-border-subtle)] bg-[var(--color-panel-bg)] p-[16px] md:p-[20px]",
        className,
      )}
    >
      {children}
    </section>
  );
}

function StatTile({ title, value, sub }: Readonly<{ title: string; value: string; sub?: string }>) {
  return (
    <div className="flex min-w-0 flex-col gap-[10px] rounded-[12px] border border-[var(--color-border-subtle)] bg-[var(--color-panel-bg)] px-[20px] pb-[22px] pt-[20px] md:px-[24px]">
      <p className="text-[15px] leading-[20px] tracking-[-0.06px] text-[var(--color-text-muted)]">{title}</p>
      <p className="text-[30px] font-medium leading-[38px] tracking-[-0.6px] text-[var(--color-text-primary)]">{value}</p>
      <Show when={!!sub}>
        <p className="text-[14px] leading-[20px] tracking-[-0.056px] text-[var(--color-text-muted)]">{sub}</p>
      </Show>
    </div>
  );
}

function fmtSeconds(s: number) {
  const whole = Math.round(s);
  const m = Math.floor(whole / 60);
  const sec = whole % 60;
  return m > 0 ? `${m}m ${sec}s` : `${sec}s`;
}

function ByWaiter({ byWaiter }: Readonly<{ byWaiter: WaiterCallsBreakdown["byWaiter"] }>) {
  const cols = "grid grid-cols-[minmax(0,1fr)_64px_92px] items-center gap-[12px] md:grid-cols-[minmax(0,1fr)_90px_110px]";
  return (
    <Card className="lg:flex-[620_1_0%]">
      <div className="flex items-center justify-between pb-[10px]">
        <h2 className="text-[16px] font-semibold leading-[22px] tracking-[-0.16px] text-[var(--color-text-primary)]">By waiter</h2>
        <span className="text-[13px] leading-[18px] text-[var(--color-text-muted)]">{byWaiter.length} waiters</span>
      </div>
      <Show when={byWaiter.length === 0}>
        <p className="py-[24px] text-center text-[14px] text-[var(--color-text-muted)]">No calls answered in this period yet.</p>
      </Show>
      <Show when={byWaiter.length > 0}>
        <div className="-mx-[16px] overflow-x-auto px-[16px] md:mx-0 md:px-0">
          <div className="min-w-[380px]" role="table" aria-label="Calls by waiter">
            <div role="row" className={cn(cols, "border-b border-[var(--color-border-subtle)] py-[8px] text-[12px] font-medium leading-[16px] text-[var(--color-text-muted)]")}>
              <span role="columnheader">Waiter</span>
              <span role="columnheader" className="text-right">Answered</span>
              <span role="columnheader" className="text-right">Avg response</span>
            </div>
            {byWaiter.map((w) => (
              <div
                key={w.waiterId}
                role="row"
                className={cn(cols, "border-b border-[var(--color-border-subtle)] py-[12px] text-[14px] font-medium leading-[20px] text-[var(--color-text-primary)] last:border-b-0")}
              >
                <span role="cell" className="truncate">{w.name}</span>
                <span role="cell" className="text-right">{w.completed}</span>
                <span role="cell" className="text-right">{fmtSeconds(w.avgResponseSeconds)}</span>
              </div>
            ))}
          </div>
        </div>
      </Show>
    </Card>
  );
}

function WhyGuestsCalled({ byReason }: Readonly<{ byReason: WaiterCallsBreakdown["byReason"] }>) {
  const totalCalls = byReason.reduce((sum, r) => sum + r.calls, 0);
  return (
    <Card className="gap-[14px] lg:flex-[360_1_0%]">
      <h2 className="text-[16px] font-semibold leading-[22px] tracking-[-0.16px] text-[var(--color-text-primary)]">Why guests called</h2>
      <Show when={byReason.length === 0}>
        <p className="py-[8px] text-[14px] text-[var(--color-text-muted)]">No calls in this period yet.</p>
      </Show>
      <ul className="flex flex-col gap-[14px]">
        {byReason.map((r) => {
          const share = totalCalls > 0 ? Math.round((r.calls / totalCalls) * 100) : 0;
          return (
            <li key={r.reasonId || "unspecified"} className="flex flex-col gap-[6px]">
              <p className="flex items-center justify-between gap-[12px]">
                <span className="text-[14px] font-medium leading-[20px] text-[var(--color-text-primary)]">{r.label}</span>
                <span className="text-[13px] leading-[18px] text-[var(--color-text-muted)]">
                  {r.calls} · {share}%
                </span>
              </p>
              <span className="h-[6px] overflow-hidden rounded-[3px] bg-[var(--color-kbd-bg)]" aria-hidden="true">
                <span className="block h-full rounded-[3px] bg-[var(--color-brand-primary)]" style={{ width: `${share}%` }} />
              </span>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}

const FILTERS: { id: Filter; label: string; count: string }[] = [
  { id: "all", label: "All", count: "86" },
  { id: "missed", label: "Missed", count: "3" },
  { id: "slow", label: "Over 2 min", count: "8" },
];

function AllRequests({
  selectedId,
  onSelect,
}: Readonly<{ selectedId: string | null; onSelect: (id: string) => void }>) {
  const [filter, setFilter] = useState<Filter>("all");
  const rows = useMemo(
    () =>
      REQUESTS.filter((r) =>
        filter === "all" ? true : filter === "missed" ? r.status === "passed" : !!r.slow,
      ),
    [filter],
  );
  const cols = "flex items-center gap-[12px]";
  const head = "text-[12px] font-medium leading-[16px] text-[var(--color-text-muted)]";
  return (
    <Card className="gap-[12px]">
      <div className="flex flex-col gap-[12px] sm:flex-row sm:items-center sm:justify-between">
        <h2 className="text-[16px] font-semibold leading-[22px] tracking-[-0.16px] text-[var(--color-text-primary)]">All requests</h2>
        <div className="flex gap-[6px]" role="tablist" aria-label="Filter requests">
          {FILTERS.map((f) => {
            const active = f.id === filter;
            return (
              <button
                key={f.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setFilter(f.id)}
                className={cn(
                  "whitespace-nowrap rounded-full px-[12px] py-[6px] text-[12px] font-medium leading-[16px] transition-colors",
                  active
                    ? "bg-[var(--color-text-primary)] text-[var(--color-panel-bg)]"
                    : "border border-[var(--color-border-subtle)] py-[5px] text-[var(--color-text-primary)] hover:bg-[var(--color-action-ghost-hover)]",
                )}
              >
                {f.label} {f.count}
              </button>
            );
          })}
        </div>
      </div>

      {/* md+ table */}
      <div className="hidden overflow-x-auto md:block">
        <div role="table" aria-label="All requests" className="lg:min-w-[860px]">
          <div role="row" className={cn(cols, "border-b border-[var(--color-border-subtle)] p-[8px]", head)}>
            <span role="columnheader" className="w-[90px] shrink-0">Time</span>
            <span role="columnheader" className="min-w-0 flex-1 lg:w-[150px] lg:flex-none">Table</span>
            <span role="columnheader" className="hidden w-[120px] shrink-0 lg:block">Reason</span>
            <span role="columnheader" className="hidden min-w-0 flex-1 lg:block">Guest note</span>
            <span role="columnheader" className="w-[130px] shrink-0">Answered by</span>
            <span role="columnheader" className="w-[100px] shrink-0">Response</span>
            <span role="columnheader" className="w-[110px] shrink-0">Status</span>
          </div>
          {rows.map((r) => {
            const selected = r.id === selectedId;
            return (
              <div
                key={r.id}
                role="row"
                tabIndex={0}
                aria-selected={selected}
                onClick={() => onSelect(r.id)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    onSelect(r.id);
                  }
                }}
                className={cn(
                  cols,
                  "cursor-pointer px-[8px] py-[12px] text-[14px] leading-[20px] text-[var(--color-text-primary)] transition-colors focus-visible:outline-none",
                  selected
                    ? "rounded-[10px] bg-[var(--color-badge-bg)]"
                    : "border-b border-[var(--color-border-subtle)] hover:bg-[var(--color-page-bg)] focus-visible:bg-[var(--color-page-bg)] last:border-b-0",
                )}
              >
                <span role="cell" className="w-[90px] shrink-0">{r.time}</span>
                <span role="cell" className="min-w-0 flex-1 truncate font-medium lg:w-[150px] lg:flex-none">{r.table}</span>
                <span role="cell" className="hidden w-[120px] shrink-0 truncate lg:block">{r.reason}</span>
                <span role="cell" className="hidden min-w-0 flex-1 truncate lg:block text-[13px] leading-[18px] text-[var(--color-text-muted)]">
                  {r.note || "—"}
                </span>
                <span role="cell" className="w-[130px] shrink-0 truncate">{r.by}</span>
                <span role="cell" className={cn("w-[100px] shrink-0", r.slow && "text-[var(--color-text-danger)]")}>{r.response}</span>
                <span role="cell" className="w-[110px] shrink-0">{statusPill(r)}</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* mobile list */}
      <ul aria-label="All requests" className="-mx-[16px] flex flex-col border-t border-[var(--color-border-subtle)] md:hidden">
        {rows.map((r) => (
          <li key={r.id} className={cn("border-b border-[var(--color-border-subtle)] last:border-b-0", r.id === selectedId && "bg-[var(--color-badge-bg)]")}>
            <ListRow
              title={r.table}
              meta={`${r.time} · ${r.reason} · ${r.by}`}
              value={<span className={cn(r.slow && "text-[var(--color-text-danger)]")}>{r.response}</span>}
              status={statusPill(r)}
              onClick={() => onSelect(r.id)}
            />
          </li>
        ))}
      </ul>
    </Card>
  );
}

function RequestDrawer({ request, onClose }: Readonly<{ request: Request | null; onClose: () => void }>) {
  const { toast } = useToast();
  return (
    <Drawer
      open={!!request}
      onClose={onClose}
      title={request ? `Call from ${request.table.split(" · ")[0]}` : ""}
      headerExtra={request ? statusPill(request) : null}
      footer={
        request ? (
          <>
            <GhostPill variant="outline" onClick={() => toast(`Opened ${request.table.split(" · ")[0]}`, "info")}>
              View table
            </GhostPill>
            <Show when={request.status === "progress"}>
              <PrimaryPill
                onClick={() => {
                  toast("Call marked as done", "success");
                  onClose();
                }}
              >
                Mark as done
              </PrimaryPill>
            </Show>
          </>
        ) : null
      }
    >
      {request && (
        <>
          <div className="flex flex-col gap-[2px]">
            <p className="text-[13px] leading-[18px] text-[var(--color-text-muted)]">Response time</p>
            <p
              className={cn(
                "text-[30px] font-medium leading-[38px] tracking-[-0.6px]",
                request.slow ? "text-[var(--color-text-danger)]" : "text-[var(--color-text-primary)]",
              )}
            >
              {request.response}
            </p>
            <p className="text-[13px] leading-[18px] text-[var(--color-text-muted)]">
              {request.slow ? "Over the 2 min target" : "Within the 2 min target"}
            </p>
          </div>

          <DetailLines
            lines={[
              ["Called at", `Sat 5 Dec · ${request.time}`],
              ["Table", request.table],
              ["Guests", request.guests],
              ["Reason", request.reason],
              ["Answered by", request.by],
            ]}
          />

          <div className="flex flex-col gap-[8px]">
            <h3 className="text-[14px] font-medium leading-[20px] tracking-[-0.056px] text-[var(--color-text-primary)]">Guest note</h3>
            <p
              className={cn(
                "rounded-[12px] border border-[var(--color-border-subtle)] px-[14px] py-[12px] text-[14px] leading-[20px]",
                request.note ? "text-[var(--color-text-primary)]" : "text-[var(--color-text-muted)]",
              )}
            >
              {request.note || "The guest didn’t add a note."}
            </p>
          </div>

          <ActivityList events={request.events.map((e) => ({ ...e, color: EVENT_COLOR[e.kind] }))} />
        </>
      )}
    </Drawer>
  );
}

/**
 * @figma-screen Owner · Reports · Waiter calls
 * @figma-node   2110:489
 * @figma-url    https://www.figma.com/design/dsroCp3uKgv0ksHAbiB2en/Servd?node-id=2110-489
 * @figma-verified 2026-12-18
 * @route /owner/reports/waiter-calls
 * @figma-note Lives on Figma page "Waiter & Kitchen" → section "Owner · Waiter calls (Desktop)"
 *   (2110:488), NOT the Business-owner page. Request-detail sub-frame 2111:588. Real stat tiles +
 *   by-waiter/by-reason breakdown wired (NOTE-36); the individual request list has no endpoint and
 *   stays mock with a disclosure (FLAG-21).
 */
export function OwnerReportsWaiterCallsScreen() {
  const { toast } = useToast();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const close = useCallback(() => setSelectedId(null), []);
  const selected = REQUESTS.find((r) => r.id === selectedId) ?? null;

  const [range, setRange] = useState<ReportRange>("today");
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState<WaiterCallsView | null>(null);
  const [breakdown, setBreakdown] = useState<WaiterCallsBreakdown | null>(null);

  useEffect(() => {
    (async () => {
      setLoading(true);
      try {
        const [s, b] = await Promise.all([
          apiClient.get<WaiterCallsView>(`${EP.OWNER_REPORTS_WAITER_CALLS}?range=${range}`),
          apiClient.get<WaiterCallsBreakdown>(`${EP.OWNER_REPORTS_WAITER_CALLS_BREAKDOWN}?range=${range}`),
        ]);
        setStats(s);
        setBreakdown(b);
      } catch (err) {
        toast(err instanceof ApiError ? resolveError(err).message : "Could not load the waiter calls report.", "error");
      } finally {
        setLoading(false);
      }
    })();
  }, [range, toast]);

  return (
    <OwnerShell pageTitle="Reports · Waiter calls">
      <ReportPage withChips>
        <header className="flex flex-col gap-[16px] md:flex-row md:items-center md:justify-between md:gap-[24px]">
          <div className="flex flex-col gap-[4px]">
            <h1 className="text-[28px] font-medium leading-[34px] tracking-[-0.7px] text-[var(--color-text-primary)] md:text-[40px] md:leading-[48px] md:tracking-[-1px]">
              Waiter calls
            </h1>
            <p className="text-[14px] leading-[20px] tracking-[-0.056px] text-[var(--color-text-muted)]">
              Every time a guest pressed “Call waiter”, who answered and how fast.
            </p>
          </div>
          <div className="flex flex-col gap-[8px] md:flex-row md:items-center md:gap-[10px]">
            <PrimaryPill onClick={() => toast("Report exported", "success")} className="w-full font-semibold md:w-auto">
              Export report
            </PrimaryPill>
          </div>
        </header>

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
          <div className="grid grid-cols-1 gap-[12px] sm:grid-cols-2 lg:grid-cols-4 lg:gap-[16px]">
            <StatTile title="Calls" value={(stats?.calls ?? 0).toLocaleString("en-NG")} />
            <StatTile
              title="Avg response time"
              value={stats ? fmtSeconds(stats.avgResponseSeconds) : "—"}
            />
            <StatTile
              title="Answered within 2 min"
              value={stats ? `${Math.round(stats.withinTwoMinPct)}%` : "—"}
              sub={stats ? `${stats.withinTwoMin.toLocaleString("en-NG")} of ${stats.calls.toLocaleString("en-NG")} calls` : undefined}
            />
            <StatTile title="Cancelled" value={(stats?.cancelled ?? 0).toLocaleString("en-NG")} />
          </div>
        )}

        <div className="rounded-[12px] border border-[var(--color-border-subtle)] bg-[var(--color-page-bg)] p-[16px]">
          <p className="text-[14px] leading-[20px] text-[var(--color-text-muted)]">
            The stat tiles, by-waiter and by-reason breakdowns above are real (FLAG-21). The request
            list below and its detail drawer are still sample data — there's no endpoint yet for
            individual call records (table, guest note, event timeline); see notice.md.
          </p>
        </div>

        <div className="flex flex-col items-start gap-[16px] lg:flex-row [&>*]:w-full">
          <ByWaiter byWaiter={breakdown?.byWaiter ?? []} />
          <WhyGuestsCalled byReason={breakdown?.byReason ?? []} />
        </div>

        <AllRequests selectedId={selectedId} onSelect={setSelectedId} />
      </ReportPage>
      <RequestDrawer request={selected} onClose={close} />
    </OwnerShell>
  );
}
