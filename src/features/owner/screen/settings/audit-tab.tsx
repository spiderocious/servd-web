import { useMemo, useState } from "react";
import { cn } from "@shared/utils/cn";
import { useToast } from "@shared/context/toast-context";
import { InlineSelect, PillButton, T } from "./shared";
import { Person } from "./staff-tab";
import type { AvatarTone } from "./team-data";

interface AuditEvent {
  id: string;
  day: number;
  time: string;
  person: string;
  role: string;
  tone: AvatarTone;
  initials?: string;
  action: string;
  details: string;
  where: string;
}

const P = {
  tunde: { person: "Tunde Bakare", role: "Manager", tone: "pink" as const },
  adaeze: { person: "Adaeze Okafor", role: "Owner", tone: "purple" as const },
  chioma: { person: "Chioma Eze", role: "Cashier", tone: "blue" as const },
  servd: {
    person: "Servd",
    role: "System",
    tone: "green" as const,
    initials: "SV",
  },
  ibrahim: { person: "Ibrahim Musa", role: "Kitchen", tone: "amber" as const },
};

const EVENTS: AuditEvent[] = [
  {
    id: "e1",
    day: 4,
    time: "9:52 pm",
    ...P.tunde,
    action: "Refund issued",
    details: "#SV-2478 · ₦15,750 to card •• 0921",
    where: "Register · Lekki",
  },
  {
    id: "e2",
    day: 4,
    time: "8:20 pm",
    ...P.tunde,
    action: "Partial refund",
    details: "#SV-2476 · ₦2,250 · wrong drink",
    where: "Register · Lekki",
  },
  {
    id: "e3",
    day: 4,
    time: "6:05 pm",
    ...P.adaeze,
    action: "Price changed",
    details: "Catfish peppersoup · ₦5,000 → ₦5,500",
    where: "Web · Lagos",
  },
  {
    id: "e4",
    day: 4,
    time: "2:14 pm",
    ...P.adaeze,
    action: "Staff invited",
    details: "Emeka Obi as Kitchen · Ikeja GRA",
    where: "Web · Lagos",
  },
  {
    id: "e5",
    day: 4,
    time: "11:30 am",
    ...P.chioma,
    action: "Marked sold out",
    details: "Goat meat peppersoup",
    where: "Register · Lekki",
  },
  {
    id: "e6",
    day: 3,
    time: "10:02 pm",
    ...P.servd,
    action: "Payout sent",
    details: "₦742,180 to GTBank •• 4417",
    where: "Automatic",
  },
  {
    id: "e7",
    day: 3,
    time: "4:47 pm",
    ...P.adaeze,
    action: "Tax paused",
    details: "Lagos consumption tax",
    where: "Web · Lagos",
  },
  {
    id: "e8",
    day: 3,
    time: "9:15 am",
    ...P.ibrahim,
    action: "Signed in",
    details: "Kitchen screen with passcode",
    where: "Victoria Island",
  },
  {
    id: "e9",
    day: 2,
    time: "9:40 pm",
    ...P.tunde,
    action: "Order voided",
    details: "#SV-2401 · ₦8,500 · guest left",
    where: "Register · Lekki",
  },
  {
    id: "e10",
    day: 2,
    time: "7:12 pm",
    ...P.chioma,
    action: "Marked sold out",
    details: "Point and kill",
    where: "Register · Lekki",
  },
  {
    id: "e11",
    day: 2,
    time: "3:30 pm",
    ...P.adaeze,
    action: "Menu published",
    details: "Dinner menu · 42 items",
    where: "Web · Lagos",
  },
  {
    id: "e12",
    day: 2,
    time: "10:02 am",
    ...P.servd,
    action: "Payout sent",
    details: "₦655,940 to GTBank •• 4417",
    where: "Automatic",
  },
  {
    id: "e13",
    day: 1,
    time: "8:44 pm",
    ...P.tunde,
    action: "Refund issued",
    details: "#SV-2350 · ₦4,200 to card •• 1180",
    where: "Register · Lekki",
  },
  {
    id: "e14",
    day: 1,
    time: "1:05 pm",
    ...P.adaeze,
    action: "Role changed",
    details: "Chioma Eze · Waiter → Cashier",
    where: "Web · Lagos",
  },
  {
    id: "e15",
    day: 1,
    time: "9:01 am",
    ...P.ibrahim,
    action: "Signed in",
    details: "Kitchen screen with passcode",
    where: "Victoria Island",
  },
  {
    id: "e16",
    day: 1,
    time: "8:30 am",
    ...P.adaeze,
    action: "Signed in",
    details: "MacBook Pro · Chrome",
    where: "Web · Lagos",
  },
];

const TOTAL_EVENTS = 1204;
const PAGE_SIZE = 8;
const COLS =
  "grid grid-cols-[150px_220px_160px_300px_minmax(166px,1fr)] items-center";
const PEOPLE = [...new Set(EVENTS.map((e) => e.person))];
const ACTIONS = [...new Set(EVENTS.map((e) => e.action))].sort();

// @figma-node 208:62141 — Owner · Settings · Audit log (tab on /owner/settings/audit-log). Blocked: the
//   only /admin/audit route is the internal Servd-admin tool's, not the owner app's (NOTE-22) — on mock.
export function AuditLogTab() {
  const { toast } = useToast();
  const [query, setQuery] = useState("");
  const [person, setPerson] = useState("all");
  const [action, setAction] = useState("all");
  const [range, setRange] = useState("7");
  const [page, setPage] = useState(0);

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return EVENTS.filter(
      (e) =>
        (person === "all" || e.person === person) &&
        (action === "all" || e.action === action) &&
        (range !== "1" || e.day === 4) &&
        (!q ||
          [e.person, e.action, e.details, e.where].some((v) =>
            v.toLowerCase().includes(q),
          )),
    );
  }, [query, person, action, range]);

  const filtered =
    query.trim() !== "" ||
    person !== "all" ||
    action !== "all" ||
    range === "1";
  const pages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
  const current = Math.min(page, pages - 1);
  const visible = rows.slice(
    current * PAGE_SIZE,
    current * PAGE_SIZE + PAGE_SIZE,
  );
  const resetPage = () => setPage(0);

  return (
    <div className="flex flex-col">
      <div className="flex w-full flex-wrap items-center gap-[10px] pb-[16px] pt-[24px]">
        <div className="flex min-w-0 flex-1 flex-col gap-[4px]">
          <h2 className={T.title}>Audit log</h2>
          <p className={T.small}>
            Every change made in Servd: who made it, when and where. Kept for 12
            months.
          </p>
        </div>
        <PillButton
          onClick={() =>
            toast(
              "Exporting audit log. We’ll email the CSV when it’s ready",
              "info",
            )
          }
        >
          Export CSV
        </PillButton>
      </div>

      <div className="flex w-full flex-wrap items-center gap-[10px] pb-[4px]">
        <input
          type="search"
          aria-label="Search audit log"
          placeholder="Search actions, people or orders"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            resetPage();
          }}
          className="min-w-[220px] flex-1 rounded-[8px] border border-[var(--color-border-subtle)] bg-[var(--color-panel-bg)] px-[12px] py-[9px] text-[14px] leading-[20px] tracking-[-0.056px] text-[var(--color-text-primary)] outline-none placeholder:text-[var(--color-text-muted)] focus-visible:border-[var(--color-brand-primary)]"
        />
        <InlineSelect
          aria-label="Person"
          value={person}
          onChange={(e) => {
            setPerson(e.target.value);
            resetPage();
          }}
        >
          <option value="all">Everyone</option>
          {PEOPLE.map((p) => (
            <option key={p}>{p}</option>
          ))}
        </InlineSelect>
        <InlineSelect
          aria-label="Action"
          value={action}
          onChange={(e) => {
            setAction(e.target.value);
            resetPage();
          }}
        >
          <option value="all">All actions</option>
          {ACTIONS.map((a) => (
            <option key={a}>{a}</option>
          ))}
        </InlineSelect>
        <InlineSelect
          aria-label="Date range"
          value={range}
          onChange={(e) => {
            setRange(e.target.value);
            resetPage();
          }}
        >
          <option value="1">Today</option>
          <option value="7">Last 7 days</option>
          <option value="30">Last 30 days</option>
          <option value="365">Last 12 months</option>
        </InlineSelect>
      </div>

      <div className="w-full overflow-x-auto">
        <div role="table" aria-label="Audit log" className="min-w-[996px]">
          <div
            role="row"
            className={cn(
              COLS,
              "border-b border-[var(--color-border-subtle)] py-[12px]",
            )}
          >
            {["Time", "Person", "Action", "Details", "Where"].map((h) => (
              <span key={h} role="columnheader" className={T.bodyMuted}>
                {h}
              </span>
            ))}
          </div>
          {visible.map((e) => (
            <div
              key={e.id}
              role="row"
              className={cn(
                COLS,
                "border-b border-[var(--color-border-subtle)] py-[11px]",
              )}
            >
              <span
                role="cell"
                className={cn(T.body, "[font-variant-numeric:tabular-nums]")}
              >
                {e.day} Dec · {e.time}
              </span>
              <span
                role="cell"
                className="flex h-[20px] min-w-0 items-center pr-[12px]"
              >
                <Person
                  name={e.person}
                  sub={e.role}
                  tone={e.tone}
                  text={e.initials}
                />
              </span>
              <span role="cell" className="flex h-[20px] items-center">
                <span className="inline-flex rounded-[6px] bg-[var(--color-kbd-bg)] px-[7px] py-[2px] text-[13px] leading-[18px] tracking-[-0.026px] text-[var(--color-text-primary)]">
                  {e.action}
                </span>
              </span>
              <span role="cell" className={cn(T.body, "truncate pr-[12px]")}>
                {e.details}
              </span>
              <span role="cell" className={cn(T.body, "truncate")}>
                {e.where}
              </span>
            </div>
          ))}
          {visible.length === 0 ? (
            <div className="flex flex-col items-start gap-[10px] py-[28px]">
              <p className={T.body}>No events match these filters.</p>
              <PillButton
                onClick={() => {
                  setQuery("");
                  setPerson("all");
                  setAction("all");
                  setRange("7");
                }}
              >
                Clear filters
              </PillButton>
            </div>
          ) : null}
        </div>
      </div>

      <div className="flex w-full items-center gap-[12px] pt-[14px]">
        <p className={cn(T.small, "flex-1")}>
          {filtered
            ? `Showing ${visible.length} of ${rows.length} matching events`
            : `Showing ${visible.length} of ${TOTAL_EVENTS.toLocaleString("en-NG")} events`}
        </p>
        {current > 0 ? (
          <button
            type="button"
            onClick={() => setPage(current - 1)}
            className={cn(
              T.bodyMuted,
              "hover:text-[var(--color-text-primary)]",
            )}
          >
            ‹ Previous
          </button>
        ) : null}
        {current < pages - 1 ? (
          <button
            type="button"
            onClick={() => setPage(current + 1)}
            className={cn(
              T.bodyMuted,
              "hover:text-[var(--color-text-primary)]",
            )}
          >
            Next ›
          </button>
        ) : null}
      </div>
    </div>
  );
}
