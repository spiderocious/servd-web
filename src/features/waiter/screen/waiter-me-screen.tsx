import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Repeat, Show } from "meemaw";
import { cn } from "@shared/utils/cn";
import { ROUTES } from "@shared/constants/routes";
import { useAuth } from "@shared/context/auth-context";
import { useToast } from "@shared/context/toast-context";
import { useTheme } from "@shared/context/theme-context";
import { apiClient } from "@shared/services/api-client";
import { EP } from "@shared/constants/endpoints";
import { ApiError } from "@shared/types/api-error";
import { resolveError } from "@shared/api/codes";
import { MaskIcon } from "@features/owner/layout/owner-nav";
import {
  bellRowUrl,
  bellSmUrl,
  checkCircleUrl,
  clockBannerUrl,
  clockEndUrl,
  eyeUrl,
  helpXUrl,
  pauseUrl,
  playUrl,
  swapUrl,
  swapWhiteUrl,
} from "@ui/assets/waiter";
import { WaiterAvatar, initialsOf, WaiterShell } from "../layout/waiter-shell";
import { shiftActions, useShift, type RosterEntryView } from "../model/shift-store";
import type { CallView } from "./waiter-calls-screen";
import type { OrderView } from "../types/orders";
import { ModalTitle, PillButton, ShiftSummaryCard, WaiterModal } from "./parts/waiter-ui";
import { useNow } from "./parts/use-now";

/*
 * Waiter · Me (Figma 6006:4570 web, 6006:3334 mobile): take a break (4657 / 3399), on break (4857 / 3515),
 * end shift hand-over (4932 / 3544), shift ended (5073 / 3609).
 *
 * Real backend: internal/modules/shift (start/break/resume/end at /staff/shift/*), plus
 * GET /staff/branches/:id/roster for the cover/hand-off colleague pickers. Break minutes
 * (ShiftView.breakMinutes) drive a real countdown off the server start timestamp. Ending the
 * shift with a handoverUserId only records who took over — it does not itself move tables, so
 * this screen also calls the floor's assign action for each of the waiter's open tables.
 */

interface OpenWorkRow {
  key: string;
  dot: string;
  text: string;
}

function openWorkRows(calls: CallView[], orders: OrderView[]): OpenWorkRow[] {
  const mineCalls = calls
    .filter((c) => c.status === "accepted")
    .map((c): OpenWorkRow => ({
      key: `call-${c.id}`,
      dot: "bg-[var(--color-brand-primary)]",
      text: `${c.reasonLabel ?? "Call"} · you’re on it`,
    }));
  const readyOrders = orders
    .filter((o) => o.status === "ready")
    .map((o): OpenWorkRow => ({
      key: `order-${o.id}`,
      dot: "bg-[var(--color-w-go)]",
      text: `Order ${o.ref} · ready at the pass`,
    }));
  return [...mineCalls, ...readyOrders];
}

function timeOfDay(ms: number) {
  return new Date(ms)
    .toLocaleTimeString("en-GB", { hour: "numeric", minute: "2-digit", hour12: true })
    .replace(/\s?(am|pm)$/i, (m) => ` ${m.trim().toLowerCase()}`);
}

function Profile({ name, branchName }: Readonly<{ name: string; branchName: string }>) {
  return (
    <div className="flex items-center gap-[14px]">
      <WaiterAvatar size={64} initials={initialsOf(name)} />
      <div className="flex min-w-0 flex-col gap-[2px]">
        <p className="text-[22px] font-semibold leading-[28px] text-[var(--color-text-primary)]">{name}</p>
        <p className="text-[13px] leading-[18px] text-[var(--color-text-muted)]">Waiter · {branchName}</p>
      </div>
    </div>
  );
}

function StatusSwitch({ onBreak, onTakeCalls, onAskBreak }: Readonly<{ onBreak: boolean; onTakeCalls: () => void; onAskBreak: () => void }>) {
  const opt = (active: boolean, tone: string) =>
    cn(
      "flex flex-1 items-center justify-center gap-[6px] rounded-full py-[10px] text-[14px] leading-[20px] transition-[background-color,box-shadow]",
      active
        ? "bg-[var(--color-panel-bg)] font-semibold text-[var(--color-text-primary)] shadow-[var(--shadow-w-switch)]"
        : "font-medium text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)]",
      active && tone,
    );
  return (
    <div role="radiogroup" aria-label="Your status" className="flex gap-[4px] rounded-full bg-[var(--color-kbd-bg)] p-[4px]">
      <button type="button" role="radio" aria-checked={!onBreak} onClick={onBreak ? onTakeCalls : undefined} className={opt(!onBreak, "")}>
        <MaskIcon src={bellSmUrl} size={16} className={!onBreak ? "text-[var(--color-done-fg)]" : ""} />
        Taking calls
      </button>
      <button type="button" role="radio" aria-checked={onBreak} onClick={onBreak ? undefined : onAskBreak} className={opt(onBreak, "")}>
        <MaskIcon src={pauseUrl} size={16} className={onBreak ? "text-[var(--color-passed-fg)]" : ""} />
        On break
      </button>
    </div>
  );
}

function Areas({ areas }: Readonly<{ areas: string[] }>) {
  return (
    <section className="flex flex-col gap-[8px]">
      <h2 className="text-[13px] font-semibold leading-[18px] text-[var(--color-text-primary)]">Your areas tonight</h2>
      <Show
        when={areas.length > 0}
        fallback={<p className="text-[13px] leading-[18px] text-[var(--color-text-muted)]">No areas set for tonight.</p>}
      >
        <div className="flex flex-wrap gap-[8px]">
          <Repeat each={areas}>
            {(a) => (
              <span
                key={a}
                className="rounded-full bg-[var(--color-badge-bg)] px-[12px] py-[7px] text-[13px] font-medium leading-[18px] text-[var(--color-text-primary)]"
              >
                {a}
              </span>
            )}
          </Repeat>
        </div>
      </Show>
    </section>
  );
}

function BreakPanel({ onBack }: Readonly<{ onBack: () => void }>) {
  const { breakStartedAt, breakMinutes } = useShift();
  const now = useNow();
  const started = breakStartedAt ?? now;
  const elapsed = Math.max(0, Math.floor((now - started) / 1000));
  const mm = Math.floor(elapsed / 60);
  const ss = String(elapsed % 60).padStart(2, "0");
  const remainingSec = breakMinutes != null ? Math.max(0, breakMinutes * 60 - elapsed) : null;
  const overtime = remainingSec === 0;
  return (
    <>
      <div
        role="timer"
        aria-live="off"
        className="flex flex-col items-center gap-[4px] rounded-[16px] border border-[var(--color-warning-border)] bg-[var(--color-warning-bg)] px-[16px] py-[18px] text-center text-[var(--color-passed-fg)]"
      >
        <p className="text-[13px] font-semibold leading-[18px]">On break</p>
        <p className="text-[40px] font-semibold leading-[48px] tabular-nums">
          {mm}:{ss}
        </p>
        <p className="text-[13px] leading-[18px]">
          {remainingSec !== null
            ? overtime
              ? "Planned break is up"
              : `${Math.ceil(remainingSec / 60)} min left of your break`
            : `on break since ${timeOfDay(started)}`}
        </p>
      </div>
      <PillButton tone="brand" icon={playUrl} className="w-full" onClick={onBack}>
        I’m back, take calls
      </PillButton>
      <div className="flex gap-[10px] rounded-[12px] bg-[var(--color-w-neutral-bg)] px-[14px] py-[12px] text-[var(--color-w-neutral-fg)]">
        <MaskIcon src={clockBannerUrl} size={18} className="mt-px" />
        <div className="flex min-w-0 flex-1 flex-col gap-[2px]">
          <p className="text-[14px] font-semibold leading-[20px]">On break since {timeOfDay(started)}</p>
          <p className="text-[13px] leading-[18px]">
            {breakMinutes != null
              ? `Planned for ${breakMinutes} min. Tap "I'm back" early if you're done sooner.`
              : `Tap "I'm back" when you're ready to take calls again.`}
          </p>
        </div>
      </div>
    </>
  );
}

interface SettingRow {
  label: string;
  icon: string;
  value?: string;
  danger?: boolean;
  onClick: () => void;
}

function SettingsList({ rows }: Readonly<{ rows: SettingRow[] }>) {
  return (
    <ul className="overflow-hidden rounded-[16px] border border-[var(--color-border-subtle)] bg-[var(--color-panel-bg)]">
      <Repeat each={rows}>
        {(r) => (
          <li key={r.label} className="border-t border-[var(--color-border-subtle)] first:border-t-0">
            <button
              type="button"
              onClick={r.onClick}
              className={cn(
                "flex w-full items-center gap-[12px] p-[14px] text-left transition-colors hover:bg-[var(--color-page-bg)]",
                r.danger ? "text-[var(--color-text-danger)]" : "text-[var(--color-text-primary)]",
              )}
            >
              <MaskIcon
                src={r.icon}
                size={18}
                className={r.danger ? "text-[var(--color-text-danger)]" : "text-[var(--color-text-muted)]"}
              />
              <span className="min-w-0 flex-1 text-[15px] font-medium leading-[20px]">{r.label}</span>
              <Show when={!!r.value}>
                <span className="text-[13px] leading-[18px] text-[var(--color-text-muted)]">{r.value}</span>
              </Show>
            </button>
          </li>
        )}
      </Repeat>
    </ul>
  );
}

const BREAK_MINUTE_OPTIONS = [10, 15, 30];

function BreakDialog({
  open,
  onClose,
  onStart,
  colleagues,
}: Readonly<{
  open: boolean;
  onClose: () => void;
  onStart: (coverUserId: string | null, minutes: number | null) => void;
  colleagues: RosterEntryView[];
}>) {
  const [coverUserId, setCoverUserId] = useState<string>("");
  const [minutes, setMinutes] = useState<number | null>(15);

  return (
    <WaiterModal open={open} onClose={onClose} label="Take a break" width={460}>
      <ModalTitle sub="New calls from your tables go to the floor while you're away. Your open orders stay with you.">
        Take a break
      </ModalTitle>

      <div className="flex flex-col gap-[6px]">
        <span className="text-[13px] font-medium leading-[18px] text-[var(--color-text-primary)]">How long?</span>
        <div role="radiogroup" aria-label="Break length" className="flex gap-[8px]">
          <Repeat each={BREAK_MINUTE_OPTIONS}>
            {(m) => (
              <button
                key={m}
                type="button"
                role="radio"
                aria-checked={minutes === m}
                onClick={() => setMinutes(m)}
                className={cn(
                  "flex-1 rounded-[12px] py-[10px] text-[14px] font-semibold leading-[20px] transition-colors",
                  minutes === m
                    ? "bg-[var(--color-brand-primary)] text-white"
                    : "border border-[var(--color-border-subtle)] bg-[var(--color-panel-bg)] text-[var(--color-text-primary)] hover:bg-[var(--color-page-bg)]",
                )}
              >
                {m} min
              </button>
            )}
          </Repeat>
          <button
            type="button"
            role="radio"
            aria-checked={minutes === null}
            onClick={() => setMinutes(null)}
            className={cn(
              "flex-1 rounded-[12px] py-[10px] text-[14px] font-semibold leading-[20px] transition-colors",
              minutes === null
                ? "bg-[var(--color-brand-primary)] text-white"
                : "border border-[var(--color-border-subtle)] bg-[var(--color-panel-bg)] text-[var(--color-text-primary)] hover:bg-[var(--color-page-bg)]",
            )}
          >
            Open-ended
          </button>
        </div>
      </div>

      <div className="flex flex-col gap-[6px]">
        <span className="text-[13px] font-medium leading-[18px] text-[var(--color-text-primary)]">Who's covering?</span>
        <Show
          when={colleagues.length > 0}
          fallback={
            <p className="rounded-[12px] bg-[var(--color-w-neutral-bg)] px-[14px] py-[12px] text-[13px] leading-[18px] text-[var(--color-w-neutral-fg)]">
              No one else is on shift right now — your manager will see you're on break.
            </p>
          }
        >
          <select
            value={coverUserId}
            onChange={(e) => setCoverUserId(e.target.value)}
            className="h-[42px] rounded-[10px] border border-[var(--color-border-subtle)] bg-[var(--color-panel-bg)] px-[12px] text-[14px] text-[var(--color-text-primary)]"
          >
            <option value="">No one in particular</option>
            <Repeat each={colleagues}>
              {(c) => (
                <option key={c.userId} value={c.userId}>
                  {c.name}
                </option>
              )}
            </Repeat>
          </select>
        </Show>
      </div>

      <div className="flex justify-end gap-[8px] pt-[2px]">
        <PillButton tone="outline" className="hidden md:flex" onClick={onClose}>
          Cancel
        </PillButton>
        <PillButton
          tone="brand"
          iconMask={pauseUrl}
          className="max-md:w-full"
          onClick={() => onStart(coverUserId || null, minutes)}
        >
          Start break
        </PillButton>
      </div>
    </WaiterModal>
  );
}

function EndShiftDialog({
  open,
  onClose,
  onEnd,
  openWork,
  colleagues,
  openTableCount,
}: Readonly<{
  open: boolean;
  onClose: () => void;
  onEnd: (handoverUserId: string | null) => void;
  openWork: OpenWorkRow[];
  colleagues: RosterEntryView[];
  openTableCount: number;
}>) {
  const [handoverUserId, setHandoverUserId] = useState<string>("");

  return (
    <WaiterModal open={open} onClose={onClose} label="End your shift" width={520}>
      <ModalTitle sub="You still have open work. Make sure a colleague or your manager knows before you go.">
        End your shift
      </ModalTitle>
      <Show
        when={openWork.length > 0}
        fallback={<p className="text-[13px] leading-[18px] text-[var(--color-text-muted)]">No open work right now.</p>}
      >
        <ul className="overflow-hidden rounded-[16px] border border-[var(--color-border-subtle)] bg-[var(--color-panel-bg)]">
          <Repeat each={openWork}>
            {(w) => (
              <li
                key={w.key}
                className="flex items-center gap-[10px] border-t border-[var(--color-border-subtle)] px-[14px] py-[11px] first:border-t-0"
              >
                <span className={cn("size-[8px] shrink-0 rounded-full", w.dot)} aria-hidden="true" />
                <span className="min-w-0 flex-1 truncate text-[13px] leading-[18px] text-[var(--color-text-primary)]">
                  {w.text}
                </span>
              </li>
            )}
          </Repeat>
        </ul>
      </Show>

      <div className="flex flex-col gap-[6px]">
        <span className="text-[13px] font-medium leading-[18px] text-[var(--color-text-primary)]">Hand over to</span>
        <Show
          when={colleagues.length > 0}
          fallback={
            <p className="rounded-[12px] bg-[var(--color-w-neutral-bg)] px-[14px] py-[12px] text-[13px] leading-[18px] text-[var(--color-w-neutral-fg)]">
              No one else is on shift right now — tell your manager before you go.
            </p>
          }
        >
          <select
            value={handoverUserId}
            onChange={(e) => setHandoverUserId(e.target.value)}
            className="h-[42px] rounded-[10px] border border-[var(--color-border-subtle)] bg-[var(--color-panel-bg)] px-[12px] text-[14px] text-[var(--color-text-primary)]"
          >
            <option value="">Don't hand over</option>
            <Repeat each={colleagues}>
              {(c) => (
                <option key={c.userId} value={c.userId}>
                  {c.name}
                </option>
              )}
            </Repeat>
          </select>
          <Show when={openTableCount > 0}>
            <p className="text-[12px] leading-[16px] text-[var(--color-text-muted)]">
              Picking someone moves your {openTableCount} open table{openTableCount === 1 ? "" : "s"} to them.
            </p>
          </Show>
        </Show>
      </div>

      <div className="flex justify-end gap-[8px]">
        <PillButton tone="outline" className="hidden md:flex" onClick={onClose}>
          Cancel
        </PillButton>
        <PillButton
          tone="brand"
          icon={swapWhiteUrl}
          className="max-md:w-full max-md:whitespace-normal"
          onClick={() => onEnd(handoverUserId || null)}
        >
          End shift
        </PillButton>
      </div>
    </WaiterModal>
  );
}

function ShiftEnded({ at, onLogout, onStay, stats }: Readonly<{ at: number; onLogout: () => void; onStay: () => void; stats: { value: string; label: string }[] }>) {
  return (
    <div className="mx-auto flex w-full max-w-[520px] flex-col items-center gap-[16px] pt-[24px] text-center">
      <span className="flex size-[64px] items-center justify-center rounded-full bg-[var(--color-positive-bg)] text-[var(--color-done-fg)]">
        <MaskIcon src={checkCircleUrl} size={30} />
      </span>
      <h1 className="text-[22px] font-semibold leading-[28px] text-[var(--color-text-primary)]">Shift ended. Nice work.</h1>
      <p className="text-[14px] leading-[20px] text-[var(--color-text-muted)]">Ended at {timeOfDay(at)}</p>
      <div className="w-full text-left">
        <ShiftSummaryCard title="Tonight" range="" stats={stats} />
      </div>
      <div className="flex w-full flex-col-reverse gap-[8px] md:flex-row">
        <PillButton tone="outline" className="md:flex-1" onClick={onStay}>
          Stay signed in
        </PillButton>
        <PillButton tone="brand" className="md:flex-1" onClick={onLogout}>
          Log out of this device
        </PillButton>
      </div>
    </div>
  );
}

/**
 * @figma-screen Waiter · Me · Profile & shift
 * @figma-node   2239:1324
 * @figma-url    https://www.figma.com/design/dsroCp3uKgv0ksHAbiB2en/Servd?node-id=2239-1324
 * @figma-mobile 2239:1324
 * @figma-web    2248:1673
 * @figma-verified 2026-12-18
 * @route /waiter/me
 * @figma-note Profile, taking-calls/on-break toggle, shift stats, areas, end-shift. State frames
 *   (mobile / web): start a break 2239:1582 / 2248:1855; break blocked (active call) 2239:1827 /
 *   2248:2065; on break 2239:2074 / 2248:2247; end-shift blocked 2239:2289 / 2248:2421; shift ended
 *   2239:2540 / 2248:2637. (Session-expired PIN 2239:2754 belongs to waiter-login-screen.) On mock (NOTE-25).
 */
export function WaiterMeScreen() {
  const { user } = useAuth();
  const { toast } = useToast();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const shift = useShift();
  const branchId = user?.homeBranchId ?? null;
  const [soundOn, setSoundOn] = useState(true);
  const [breakOpen, setBreakOpen] = useState(false);
  const [endOpen, setEndOpen] = useState(false);
  const [endedAt, setEndedAt] = useState<number | null>(null);
  const [calls, setCalls] = useState<CallView[]>([]);
  const [orders, setOrders] = useState<OrderView[]>([]);
  const [roster, setRoster] = useState<RosterEntryView[]>([]);
  const [openTableSessions, setOpenTableSessions] = useState<string[]>([]);

  useEffect(() => {
    if (!branchId) return;
    apiClient
      .get<CallView[]>(EP.STAFF_BRANCH_CALLS(branchId))
      .then((rows) => setCalls(rows ?? []))
      .catch(() => setCalls([]));
    apiClient
      .get<OrderView[]>(EP.STAFF_BRANCH_ORDERS(branchId))
      .then((rows) => setOrders(rows ?? []))
      .catch(() => setOrders([]));
    apiClient
      .get<RosterEntryView[]>(EP.STAFF_BRANCH_ROSTER(branchId))
      .then((rows) => setRoster(rows ?? []))
      .catch(() => setRoster([]));
    apiClient
      .get<{ sessionId: string; ownerUserId: string | null }[]>(EP.STAFF_BRANCH_FLOOR(branchId))
      .then((rows) => setOpenTableSessions((rows ?? []).filter((r) => r.ownerUserId === user?.id).map((r) => r.sessionId)))
      .catch(() => setOpenTableSessions([]));
  }, [branchId, user?.id]);

  const colleagues = roster.filter((r) => r.userId !== user?.id);

  const onBreak = shift.status === "break";
  const logout = () => navigate(ROUTES.WAITER.LOGIN.absPath);

  const doneCalls = calls.filter((c) => c.status === "done");
  const respondedCalls = calls.filter((c) => c.responseSeconds !== null);
  const avgResponseSec =
    respondedCalls.length === 0 ? null : Math.round(respondedCalls.reduce((s, c) => s + (c.responseSeconds ?? 0), 0) / respondedCalls.length);
  const avgResponseLabel = avgResponseSec === null ? "—" : `${Math.floor(avgResponseSec / 60)}m ${avgResponseSec % 60}s`;
  const servedOrders = orders.filter((o) => o.status === "served").length;

  const shiftStats = [
    { value: String(doneCalls.length), label: "Calls answered" },
    { value: avgResponseLabel, label: "Avg response" },
    { value: String(servedOrders), label: "Orders served" },
  ];

  if (shift.status === "off" && endedAt !== null) {
    return (
      <WaiterShell>
        <ShiftEnded
          at={endedAt ?? Date.now()}
          onLogout={logout}
          onStay={() => toast("You’ll stay signed in on this device", "info")}
          stats={shiftStats}
        />
      </WaiterShell>
    );
  }

  const rows: SettingRow[] = [
    {
      label: "Notifications",
      icon: bellRowUrl,
      value: soundOn ? "Sound on" : "Sound off",
      onClick: () => {
        toast(soundOn ? "Call sounds off. You’ll still feel a buzz." : "Call sounds on", "info");
        setSoundOn(!soundOn);
      },
    },
    { label: "Appearance", icon: eyeUrl, value: theme === "dark" ? "Dark" : "Light", onClick: toggleTheme },
    // Multi-branch switching has no real data source here (homeBranchId is fixed per staff
    // account server-side) — the row stays, worded honestly instead of naming a fake branch.
    { label: "Branch", icon: swapUrl, onClick: () => toast("Your branch is set by your manager.", "info") },
    { label: "Help & report a problem", icon: helpXUrl, onClick: () => toast("Help centre coming soon", "info") },
    { label: "End shift", icon: clockEndUrl, danger: true, onClick: () => setEndOpen(true) },
  ];

  async function startShift() {
    if (!branchId) return;
    try {
      await shiftActions.start(branchId);
      await shift.refresh();
    } catch (err) {
      toast(err instanceof ApiError ? resolveError(err).message : "Could not start your shift.", "error");
    }
  }

  async function endBreak() {
    try {
      await shiftActions.endBreak();
      await shift.refresh();
      toast("Welcome back. Calls are coming to you again.", "success");
    } catch (err) {
      toast(err instanceof ApiError ? resolveError(err).message : "Could not resume.", "error");
    }
  }

  async function startBreak(coverUserId: string | null, minutes: number | null) {
    try {
      await shiftActions.startBreak(coverUserId, minutes);
      await shift.refresh();
      setBreakOpen(false);
      toast("Break started.", "success");
    } catch (err) {
      toast(err instanceof ApiError ? resolveError(err).message : "Could not start your break.", "error");
    }
  }

  async function endShift(handoverUserId: string | null) {
    try {
      await shiftActions.endShift(handoverUserId);
      if (handoverUserId) {
        await Promise.all(
          openTableSessions.map((sessionId) =>
            apiClient.post(EP.STAFF_SESSION_ASSIGN(sessionId), { ownerUserId: handoverUserId }).catch(() => {}),
          ),
        );
      }
      setEndedAt(Date.now());
      setEndOpen(false);
      await shift.refresh();
    } catch (err) {
      toast(err instanceof ApiError ? resolveError(err).message : "Could not end your shift.", "error");
    }
  }

  if (shift.status !== "on" && shift.status !== "break") {
    return (
      <WaiterShell>
        <div className="mx-auto flex w-full max-w-[420px] flex-col items-center gap-[16px] pt-[40px] text-center">
          <Profile name={user?.name ?? "Waiter"} branchName="" />
          <p className="text-[14px] leading-[20px] text-[var(--color-text-muted)]">You're not on shift yet.</p>
          <PillButton tone="brand" icon={playUrl} onClick={startShift}>
            Start your shift
          </PillButton>
        </div>
      </WaiterShell>
    );
  }

  return (
    <WaiterShell>
      <div className="flex flex-col gap-[16px] lg:flex-row lg:items-start lg:gap-[24px]">
        <div className="flex w-full flex-col gap-[16px] lg:w-[480px] lg:shrink-0">
          <h1 className="hidden text-[28px] font-medium leading-[34px] tracking-[-0.28px] text-[var(--color-text-primary)] md:block">
            Me
          </h1>
          <Profile name={user?.name ?? "Waiter"} branchName="" />
          <StatusSwitch onBreak={onBreak} onAskBreak={() => setBreakOpen(true)} onTakeCalls={endBreak} />
          <Show
            when={onBreak}
            fallback={
              <>
                <ShiftSummaryCard title="This shift" range="" stats={shiftStats} />
                <Areas areas={shift.areasTonight} />
              </>
            }
          >
            <BreakPanel onBack={endBreak} />
          </Show>
        </div>

        <div className="flex min-w-0 flex-1 flex-col gap-[16px]">
          <h2 className="hidden text-[13px] font-medium leading-[18px] text-[var(--color-text-muted)] lg:block">Settings</h2>
          <SettingsList rows={rows} />
          <button
            type="button"
            onClick={logout}
            className="w-fit self-center text-[15px] font-semibold leading-[20px] text-[var(--color-text-danger)] hover:underline lg:self-start"
          >
            Log out
          </button>
        </div>
      </div>

      <BreakDialog open={breakOpen} onClose={() => setBreakOpen(false)} onStart={startBreak} colleagues={colleagues} />
      <EndShiftDialog
        open={endOpen}
        onClose={() => setEndOpen(false)}
        onEnd={endShift}
        openWork={openWorkRows(calls, orders)}
        colleagues={colleagues}
        openTableCount={openTableSessions.length}
      />
    </WaiterShell>
  );
}
