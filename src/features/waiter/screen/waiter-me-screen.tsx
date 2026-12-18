import { useState, type ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { Repeat, Show } from "meemaw";
import { cn } from "@shared/utils/cn";
import { ROUTES } from "@shared/constants/routes";
import { useToast } from "@shared/context/toast-context";
import { useTheme } from "@shared/context/theme-context";
import { MaskIcon } from "@features/owner/layout/owner-nav";
import {
  bellRowUrl,
  bellSmUrl,
  checkCircleUrl,
  chevronPickerUrl,
  chevronSmUrl,
  clockBannerUrl,
  clockEndUrl,
  eyeUrl,
  helpXUrl,
  pauseUrl,
  playUrl,
  swapUrl,
  swapWhiteUrl,
} from "@ui/assets/waiter";
import { WaiterAvatar, WaiterShell } from "../layout/waiter-shell";
import { shiftActions, useShift } from "../model/shift-store";
import { SHIFT_STATS } from "../mocks/waiter-mock";
import { ModalTitle, PillButton, ShiftSummaryCard, WaiterModal } from "./parts/waiter-ui";
import { useNow } from "./parts/use-now";

/*
 * Waiter · Me (Figma 6006:4570 web, 6006:3334 mobile): take a break (4657 / 3399), on break (4857 / 3515),
 * end shift hand-over (4932 / 3544), shift ended (5073 / 3609).
 */

interface Colleague {
  initials: string;
  name: string;
  meta: string;
  area: string;
}

const COLLEAGUES: Colleague[] = [
  { initials: "AO", name: "Amaka Obi", meta: "On shift until 1:00 am · 2 tables", area: "Main hall · 2 tables · available" },
  { initials: "BE", name: "Blessing Eze", meta: "On shift until 12:00 am · 1 table", area: "Terrace · 1 table · available" },
  { initials: "CO", name: "Chidi Okafor", meta: "On shift until 1:00 am · 3 tables", area: "Bar · 3 tables · busy" },
];

const OPEN_WORK = [
  { table: "Table 9", dot: "bg-[var(--color-brand-primary)]", text: "You’re on it · Order more" },
  { table: "Table 2", dot: "bg-[var(--color-negative-fg)]", text: "Calling you · Ask a question" },
  { table: "Table 4", dot: "bg-[var(--color-w-go)]", text: "Food ready at the pass" },
];

const BREAK_OPTIONS: { label: string; minutes: number | null }[] = [
  { label: "10 min", minutes: 10 },
  { label: "15 min", minutes: 15 },
  { label: "30 min", minutes: 30 },
  { label: "Until back", minutes: null },
];

function timeOfDay(ms: number) {
  return new Date(ms)
    .toLocaleTimeString("en-GB", { hour: "numeric", minute: "2-digit", hour12: true })
    .replace(/\s?(am|pm)$/i, (m) => ` ${m.trim().toLowerCase()}`);
}

function Profile() {
  return (
    <div className="flex items-center gap-[14px]">
      <WaiterAvatar size={64} />
      <div className="flex min-w-0 flex-col gap-[2px]">
        <p className="text-[22px] font-semibold leading-[28px] text-[var(--color-text-primary)]">Tunde Bakare</p>
        <p className="text-[13px] leading-[18px] text-[var(--color-text-muted)]">Waiter · The Peppersoup Villa, Lekki</p>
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

function Areas() {
  return (
    <section className="flex flex-col gap-[8px]">
      <h2 className="text-[13px] font-semibold leading-[18px] text-[var(--color-text-primary)]">Your areas tonight</h2>
      <div className="flex flex-wrap gap-[8px]">
        <Repeat each={["Main hall · T1 to T3, T12", "Terrace · T4 to T7, T9"]}>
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
    </section>
  );
}

function BreakPanel({ onBack, cover }: Readonly<{ onBack: () => void; cover: Colleague }>) {
  const { breakMinutes, breakStartedAt } = useShift();
  const now = useNow();
  const started = breakStartedAt ?? now;
  const elapsed = Math.max(0, Math.floor((now - started) / 1000));
  const total = breakMinutes === null ? null : breakMinutes * 60;
  const shown = total === null ? elapsed : Math.max(0, total - elapsed);
  const over = total !== null && shown === 0;
  const mm = Math.floor(shown / 60);
  const ss = String(shown % 60).padStart(2, "0");
  const first = cover.name.split(" ")[0];
  return (
    <>
      <div
        role="timer"
        aria-live="off"
        className="flex flex-col items-center gap-[4px] rounded-[16px] border border-[var(--color-warning-border)] bg-[var(--color-warning-bg)] px-[16px] py-[18px] text-center text-[var(--color-passed-fg)]"
      >
        <p className="text-[13px] font-semibold leading-[18px]">{over ? "Break’s over" : "On break"}</p>
        <p className="text-[40px] font-semibold leading-[48px] tabular-nums">
          {mm}:{ss}
        </p>
        <p className="text-[13px] leading-[18px]">
          {total === null
            ? `on break · ${first} is taking your calls`
            : over
              ? `Your manager has been told · ${first} still has your calls`
              : `left of ${breakMinutes} min · ${first} is taking your calls`}
        </p>
      </div>
      <PillButton tone="brand" icon={playUrl} className="w-full" onClick={onBack}>
        I’m back, take calls
      </PillButton>
      <div className="flex gap-[10px] rounded-[12px] bg-[var(--color-w-neutral-bg)] px-[14px] py-[12px] text-[var(--color-w-neutral-fg)]">
        <MaskIcon src={clockBannerUrl} size={18} className="mt-px" />
        <div className="flex min-w-0 flex-1 flex-col gap-[2px]">
          <p className="text-[14px] font-semibold leading-[20px]">
            {total === null ? `On break since ${timeOfDay(started)}` : `Break ends at ${timeOfDay(started + total * 1000)}`}
          </p>
          <p className="text-[13px] leading-[18px]">
            We’ll buzz you 2 minutes before. If you don’t come back, calls keep going to {first} and your manager is told.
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
              <Show when={!r.danger}>
                <MaskIcon src={chevronSmUrl} size={16} className="text-[var(--color-text-muted)]" />
              </Show>
            </button>
          </li>
        )}
      </Repeat>
    </ul>
  );
}

function ColleagueCard({ c, sub, trailing }: Readonly<{ c: Colleague; sub: string; trailing?: ReactNode }>) {
  return (
    <>
      <WaiterAvatar size={32} initials={c.initials} tone="pink" />
      <span className="flex min-w-0 flex-1 flex-col text-left">
        <span className="truncate text-[14px] font-semibold leading-[20px] text-[var(--color-text-primary)]">{c.name}</span>
        <span className="truncate text-[12px] leading-[16px] text-[var(--color-text-muted)]">{sub}</span>
      </span>
      {trailing}
    </>
  );
}

function BreakDialog({
  open,
  onClose,
  cover,
  onChangeCover,
  onStart,
}: Readonly<{
  open: boolean;
  onClose: () => void;
  cover: Colleague;
  onChangeCover: () => void;
  onStart: (minutes: number | null) => void;
}>) {
  const [minutes, setMinutes] = useState<number | null>(15);
  const first = cover.name.split(" ")[0];
  return (
    <WaiterModal open={open} onClose={onClose} label="Take a break" width={460}>
      <ModalTitle sub={`New calls from your tables go to ${first} while you’re away. Your open orders stay with you.`}>
        Take a break
      </ModalTitle>
      <p className="text-[14px] font-medium leading-[20px] text-[var(--color-text-primary)]">How long?</p>
      <div role="radiogroup" aria-label="Break length" className="flex gap-[8px]">
        <Repeat each={BREAK_OPTIONS}>
          {(o) => (
            <button
              key={o.label}
              type="button"
              role="radio"
              aria-checked={minutes === o.minutes}
              onClick={() => setMinutes(o.minutes)}
              className={cn(
                "flex-1 whitespace-nowrap rounded-[12px] py-[11px] text-[14px] font-semibold leading-[20px] transition-colors",
                minutes === o.minutes
                  ? "bg-[var(--color-brand-primary)] text-white"
                  : "border border-[var(--color-border-subtle)] bg-[var(--color-panel-bg)] text-[var(--color-text-primary)] hover:bg-[var(--color-page-bg)]",
              )}
            >
              {o.label}
            </button>
          )}
        </Repeat>
      </div>
      <div className="flex items-center gap-[10px] rounded-[12px] bg-[var(--color-page-bg)] px-[12px] py-[10px]">
        <ColleagueCard
          c={cover}
          sub={cover.area}
          trailing={
            <button
              type="button"
              onClick={onChangeCover}
              className="shrink-0 text-[14px] font-semibold leading-[20px] text-[var(--color-brand-primary)] hover:underline"
            >
              Change
            </button>
          }
        />
      </div>
      <div className="flex justify-end gap-[8px] pt-[2px]">
        <PillButton tone="outline" className="hidden md:flex" onClick={onClose}>
          Cancel
        </PillButton>
        <PillButton tone="brand" iconMask={pauseUrl} className="max-md:w-full" onClick={() => onStart(minutes)}>
          {minutes === null ? "Start break" : `Start ${minutes} min break`}
        </PillButton>
      </div>
    </WaiterModal>
  );
}

function EndShiftDialog({
  open,
  onClose,
  to,
  onPick,
  onEnd,
}: Readonly<{
  open: boolean;
  onClose: () => void;
  to: Colleague;
  onPick: (c: Colleague) => void;
  onEnd: () => void;
}>) {
  const first = to.name.split(" ")[0];
  const note = (
    <p className="text-[12px] leading-[16px] text-[var(--color-text-muted)] max-md:order-last max-md:text-center">
      {first} and your manager get a notification. Open orders and calls move with the tables.
    </p>
  );
  return (
    <WaiterModal open={open} onClose={onClose} label="Hand over before you go" width={520}>
      <ModalTitle sub="You still have open work. Pick who takes it so no guest is left waiting.">
        Hand over before you go
      </ModalTitle>
      <ul className="overflow-hidden rounded-[16px] border border-[var(--color-border-subtle)] bg-[var(--color-panel-bg)]">
        <Repeat each={OPEN_WORK}>
          {(w) => (
            <li
              key={w.table}
              className="flex items-center gap-[10px] border-t border-[var(--color-border-subtle)] px-[14px] py-[11px] first:border-t-0"
            >
              <span className={cn("size-[8px] shrink-0 rounded-full", w.dot)} aria-hidden="true" />
              <span className="text-[14px] font-semibold leading-[20px] text-[var(--color-text-primary)]">{w.table}</span>
              <span className="min-w-0 flex-1 truncate text-right text-[13px] leading-[18px] text-[var(--color-text-muted)]">
                {w.text}
              </span>
            </li>
          )}
        </Repeat>
      </ul>
      <label htmlFor="handover-to" className="text-[14px] font-medium leading-[20px] text-[var(--color-text-primary)]">
        Hand over to
      </label>
      <div className="relative flex items-center gap-[10px] rounded-[12px] border-2 border-[var(--color-brand-primary)] px-[12px] py-[10px] has-[:focus-visible]:shadow-[0_0_0_3px_var(--color-badge-bg)]">
        <ColleagueCard
          c={to}
          sub={to.meta}
          trailing={<MaskIcon src={chevronPickerUrl} size={16} className="rotate-90 text-[var(--color-text-muted)]" />}
        />
        <select
          id="handover-to"
          value={to.initials}
          onChange={(e) => onPick(COLLEAGUES.find((c) => c.initials === e.target.value) ?? to)}
          className="absolute inset-0 cursor-pointer opacity-0"
        >
          <Repeat each={COLLEAGUES}>
            {(c) => (
              <option key={c.initials} value={c.initials}>
                {c.name} · {c.meta}
              </option>
            )}
          </Repeat>
        </select>
      </div>
      <div className="flex flex-col gap-[14px]">
        {note}
        <div className="flex justify-end gap-[8px]">
          <PillButton tone="outline" className="hidden md:flex" onClick={onClose}>
            Cancel
          </PillButton>
          <PillButton tone="brand" icon={swapWhiteUrl} className="max-md:w-full max-md:whitespace-normal" onClick={onEnd}>
            Hand over your 9 tables and end shift
          </PillButton>
        </div>
      </div>
    </WaiterModal>
  );
}

function ShiftEnded({ to, at, onLogout, onStay }: Readonly<{ to: Colleague; at: number; onLogout: () => void; onStay: () => void }>) {
  return (
    <div className="mx-auto flex w-full max-w-[520px] flex-col items-center gap-[16px] pt-[24px] text-center">
      <span className="flex size-[64px] items-center justify-center rounded-full bg-[var(--color-positive-bg)] text-[var(--color-done-fg)]">
        <MaskIcon src={checkCircleUrl} size={30} />
      </span>
      <h1 className="text-[22px] font-semibold leading-[28px] text-[var(--color-text-primary)]">Shift ended. Nice work, Tunde</h1>
      <p className="text-[14px] leading-[20px] text-[var(--color-text-muted)]">
        9 tables handed to {to.name.split(" ")[0]} at {timeOfDay(at)}
      </p>
      <div className="w-full text-left">
        <ShiftSummaryCard
          title="Tonight"
          range="5:00 pm to 11:00 pm"
          stats={[...SHIFT_STATS.slice(0, 3), { value: "₦412,300", label: "Sales on your tables" }]}
        />
      </div>
      <div className="flex w-full flex-col-reverse gap-[8px] md:flex-row">
        <PillButton tone="outline" className="md:flex-1" onClick={onStay}>
          Stay signed in
        </PillButton>
        <PillButton tone="brand" className="md:flex-1" onClick={onLogout}>
          Log out of this device
        </PillButton>
      </div>
      <p className="text-[13px] leading-[18px] text-[var(--color-text-muted)]">Next shift: Thursday 5:00 pm · Main hall</p>
    </div>
  );
}

export function WaiterMeScreen() {
  const { toast } = useToast();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const shift = useShift();
  const [soundOn, setSoundOn] = useState(true);
  const [breakOpen, setBreakOpen] = useState(false);
  const [endOpen, setEndOpen] = useState(false);
  const [cover, setCover] = useState(COLLEAGUES[0]);
  const [handTo, setHandTo] = useState(COLLEAGUES[0]);
  const [endedAt, setEndedAt] = useState(() => Date.now());

  const onBreak = shift.status === "break";
  const logout = () => navigate(ROUTES.WAITER.LOGIN.absPath);

  if (shift.status === "off") {
    return (
      <WaiterShell>
        <ShiftEnded
          to={handTo}
          at={endedAt}
          onLogout={logout}
          onStay={() => toast("You’ll stay signed in on this device", "info")}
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
    { label: "Switch branch", icon: swapUrl, value: "Lekki", onClick: () => toast("You only work at Lekki today", "info") },
    { label: "Help & report a problem", icon: helpXUrl, onClick: () => toast("Help centre coming soon", "info") },
    { label: "End shift", icon: clockEndUrl, danger: true, onClick: () => setEndOpen(true) },
  ];

  return (
    <WaiterShell>
      <div className="flex flex-col gap-[16px] lg:flex-row lg:items-start lg:gap-[24px]">
        <div className="flex w-full flex-col gap-[16px] lg:w-[480px] lg:shrink-0">
          <h1 className="hidden text-[28px] font-medium leading-[34px] tracking-[-0.28px] text-[var(--color-text-primary)] md:block">
            Me
          </h1>
          <Profile />
          <StatusSwitch
            onBreak={onBreak}
            onAskBreak={() => setBreakOpen(true)}
            onTakeCalls={() => {
              shiftActions.endBreak();
              toast("Welcome back. Calls are coming to you again.", "success");
            }}
          />
          <Show
            when={onBreak}
            fallback={
              <>
                <ShiftSummaryCard title="This shift" range="5:00 pm to 11:00 pm" stats={SHIFT_STATS} />
                <Areas />
              </>
            }
          >
            <BreakPanel
              cover={cover}
              onBack={() => {
                shiftActions.endBreak();
                toast("Welcome back. Calls are coming to you again.", "success");
              }}
            />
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

      <BreakDialog
        open={breakOpen}
        onClose={() => setBreakOpen(false)}
        cover={cover}
        onChangeCover={() => setCover((c) => COLLEAGUES[(COLLEAGUES.indexOf(c) + 1) % COLLEAGUES.length])}
        onStart={(m) => {
          shiftActions.startBreak(m);
          setBreakOpen(false);
          toast(`Break started. ${cover.name.split(" ")[0]} is taking your calls.`, "success");
        }}
      />
      <EndShiftDialog
        open={endOpen}
        onClose={() => setEndOpen(false)}
        to={handTo}
        onPick={setHandTo}
        onEnd={() => {
          setEndedAt(Date.now());
          shiftActions.endShift();
          setEndOpen(false);
          toast(`9 tables handed to ${handTo.name.split(" ")[0]}`, "success");
        }}
      />
    </WaiterShell>
  );
}
