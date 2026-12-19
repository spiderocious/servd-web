import { cn } from '@shared/utils/cn'
import {
  alertUrl,
  bellMutedUrl,
  bellWhiteUrl,
  checkLgUrl,
  checkSmUrl,
  iconMonitorUrl,
  iconMoonUrl,
  iconSunUrl,
  iconXUrl,
  radioOnUrl,
  stepActiveUrl,
} from '@ui/assets/menu'
import { Repeat, Show } from 'meemaw'
import { useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { DISPLAY } from './menu-parts'
import {
  formatClock,
  formatTimeOfDay,
  type WaiterCall,
} from './use-waiter-call'

/* ── Overlay shells ──────────────────────────────────────────────── */

function useEscape(onClose: () => void) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = prev
    }
  }, [onClose])
}

/** Mobile bottom sheet with grabber, sliding up over a dark scrim. */
function BottomSheet({
  label,
  onClose,
  children,
}: Readonly<{ label: string; onClose: () => void; children: ReactNode }>) {
  useEscape(onClose)
  return (
    <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label={label}>
      <div
        aria-hidden="true"
        onClick={onClose}
        className="absolute inset-0 bg-[#0000008c] motion-safe:animate-[menu-fade-in_200ms_ease-out]"
      />
      <div className="absolute inset-x-0 bottom-0 flex max-h-[92dvh] flex-col items-center gap-5 overflow-y-auto rounded-t-[24px] bg-[var(--color-panel-bg)] px-4 pb-[34px] pt-3 motion-safe:animate-[menu-sheet-in_280ms_cubic-bezier(0.2,0.9,0.3,1)]">
        <div aria-hidden="true" className="h-1 w-9 shrink-0 rounded-[2px] bg-[var(--color-border-subtle)]" />
        {children}
      </div>
    </div>
  )
}

/** Centred full-screen modal (desktop call-waiter + every waiter status card). */
function CenteredModal({
  label,
  onClose,
  children,
  className,
}: Readonly<{ label: string; onClose: () => void; children: ReactNode; className?: string }>) {
  useEscape(onClose)
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto p-4"
      role="dialog"
      aria-modal="true"
      aria-label={label}
    >
      <div
        aria-hidden="true"
        onClick={onClose}
        className="fixed inset-0 bg-[#0000008c] motion-safe:animate-[menu-fade-in_200ms_ease-out]"
      />
      <div
        className={cn(
          'relative w-full overflow-clip rounded-[24px] bg-[var(--color-panel-bg)] motion-safe:animate-[menu-pop-in_260ms_cubic-bezier(0.2,0.9,0.3,1)]',
          className,
        )}
      >
        {children}
      </div>
    </div>
  )
}

function CloseButton({ onClick, label = 'Close' }: Readonly<{ onClick: () => void; label?: string }>) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className="flex size-8 shrink-0 items-center justify-center rounded-2xl bg-[var(--menu-nav-active)] transition-[filter] hover:brightness-95"
    >
      <img alt="" src={iconXUrl} width={16} height={16} />
    </button>
  )
}

function MaskIcon({ src, className }: Readonly<{ src: string; className?: string }>) {
  return (
    <span
      aria-hidden="true"
      className={cn('block size-5 shrink-0 bg-current', className)}
      style={{ maskImage: `url("${src}")`, WebkitMaskImage: `url("${src}")`, maskSize: '100% 100%', WebkitMaskSize: '100% 100%' }}
    />
  )
}

/* ── Appearance ──────────────────────────────────────────────────── */

export type Appearance = 'light' | 'dark' | 'system'

const APPEARANCE_OPTIONS: {
  id: Appearance
  label: string
  icon: string
  mobileHint: string
  desktopHint: string
}[] = [
  { id: 'light', label: 'Light', icon: iconSunUrl, mobileHint: 'Bright and clear in daylight', desktopHint: 'Bright and clear' },
  { id: 'dark', label: 'Dark', icon: iconMoonUrl, mobileHint: 'Easier on the eyes in a dim room', desktopHint: 'Easier in a dim room' },
  { id: 'system', label: 'System', icon: iconMonitorUrl, mobileHint: 'Follows your phone’s setting', desktopHint: 'Match my device' },
]

function AppearanceOptions({
  value,
  onChange,
  variant,
}: Readonly<{ value: Appearance; onChange: (v: Appearance) => void; variant: 'sheet' | 'popover' }>) {
  const sheet = variant === 'sheet'
  return (
    <div role="radiogroup" aria-label="Appearance" className={cn('flex w-full flex-col', sheet ? 'gap-2.5' : 'gap-2')}>
      <Repeat each={APPEARANCE_OPTIONS}>
        {(opt) => {
          const on = opt.id === value
          return (
            <button
              key={opt.id}
              type="button"
              role="radio"
              aria-checked={on}
              onClick={() => onChange(opt.id)}
              className={cn(
                'flex h-[60px] w-full items-center gap-3 text-left transition-colors',
                sheet ? 'rounded-[14px] px-4 py-3.5' : 'rounded-[12px] px-3 py-2.5',
                on
                  ? 'border-[1.5px] border-[var(--color-brand-primary)] bg-[var(--menu-badge-bg)]'
                  : 'border border-[var(--color-border-subtle)] bg-[var(--color-panel-bg)] hover:bg-[var(--color-page-bg)]',
              )}
            >
              <MaskIcon
                src={opt.icon}
                className={on ? 'text-[var(--color-brand-primary)]' : 'text-[var(--color-text-primary)]'}
              />
              <span className="flex min-w-0 flex-1 flex-col gap-0.5 whitespace-nowrap">
                <span className="text-[15px] font-medium leading-5 text-[var(--color-text-primary)]">{opt.label}</span>
                <span className="truncate text-[12px] leading-4 text-[var(--color-text-muted)]">
                  {sheet ? opt.mobileHint : opt.desktopHint}
                </span>
              </span>
              {on ? (
                <img alt="" src={radioOnUrl} width={20} height={20} />
              ) : (
                <span className="size-5 shrink-0 rounded-[10px] border-[1.5px] border-[var(--color-border-subtle)]" />
              )}
            </button>
          )
        }}
      </Repeat>
    </div>
  )
}

// @figma-node 2036:1048 — Guest · Appearance sheet (mobile overlay on Menu/Browse)
export function AppearanceSheet({
  value,
  onChange,
  onClose,
}: Readonly<{ value: Appearance; onChange: (v: Appearance) => void; onClose: () => void }>) {
  return (
    <BottomSheet label="Appearance" onClose={onClose}>
      <div className="flex w-full items-start gap-3">
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <h2 className={cn(DISPLAY, 'text-[24px] leading-7 text-[var(--color-text-primary)]')}>Appearance</h2>
          <p className="text-[13px] leading-[18px] text-[var(--color-text-muted)]">
            Pick how the menu looks on this phone. We’ll remember it next time you scan.
          </p>
        </div>
        <CloseButton onClick={onClose} />
      </div>
      <AppearanceOptions value={value} onChange={onChange} variant="sheet" />
    </BottomSheet>
  )
}

// @figma-node 2036:4496 — Guest · Appearance popover (web overlay on Menu/Browse)
export function AppearancePopover({
  value,
  onChange,
  onClose,
}: Readonly<{ value: Appearance; onChange: (v: Appearance) => void; onClose: () => void }>) {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const onDown = (e: PointerEvent) => {
      const anchor = ref.current?.parentElement
      if (anchor && !anchor.contains(e.target as Node)) onClose()
    }
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    document.addEventListener('pointerdown', onDown)
    window.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onDown)
      window.removeEventListener('keydown', onKey)
    }
  }, [onClose])

  return (
    <div
      ref={ref}
      role="dialog"
      aria-label="Appearance"
      className="absolute right-0 top-[calc(100%+48px)] z-40 flex w-[300px] origin-top-right flex-col gap-3 overflow-clip rounded-[18px] border border-[var(--color-border-subtle)] bg-[var(--color-panel-bg)] px-3 pb-3 pt-4 shadow-[0px_16px_40px_-8px_rgba(0,0,0,0.22)] motion-safe:animate-[menu-pop-in_200ms_cubic-bezier(0.2,0.9,0.3,1)]"
    >
      <div className="flex flex-col gap-0.5 whitespace-nowrap px-1">
        <h2 className={cn(DISPLAY, 'text-[18px] leading-[22px] text-[var(--color-text-primary)]')}>Appearance</h2>
        <p className="text-[12px] leading-4 text-[var(--color-text-muted)]">Saved on this device</p>
      </div>
      <AppearanceOptions value={value} onChange={onChange} variant="popover" />
    </div>
  )
}

/* ── Call a waiter (form) ────────────────────────────────────────── */

export type CallReason = { id: string; label: string }

type CallFormProps = {
  table: string
  reasons: CallReason[]
  error?: string | null
  onSubmit: (reasonId: string | null, note: string) => void
  onClose: () => void
}

function CallWaiterForm({ table, reasons, error, onSubmit, onClose }: Readonly<CallFormProps>) {
  const [reasonId, setReasonId] = useState<string | null>(null)
  const [note, setNote] = useState('')

  return (
    <>
      <div className="flex w-full items-start gap-3">
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <h2 className={cn(DISPLAY, 'text-[24px] leading-7 text-[var(--color-text-primary)]')}>Call a waiter</h2>
          <p className="text-[13px] leading-[18px] text-[var(--color-text-muted)]">
            The next free waiter will come to {table}. Tell them why so they bring the right thing.
          </p>
        </div>
        <CloseButton onClick={onClose} />
      </div>

      <p id="call-reason-label" className="w-full text-[13px] font-medium leading-[18px] text-[var(--color-text-primary)]">
        What do you need?
      </p>

      <div role="radiogroup" aria-labelledby="call-reason-label" className="flex w-full flex-wrap gap-2">
        <Repeat each={reasons}>
          {(r) => {
            const on = r.id === reasonId
            return (
              <button
                key={r.id}
                type="button"
                role="radio"
                aria-checked={on}
                onClick={() => setReasonId(on ? null : r.id)}
                className={cn(
                  'rounded-full border px-3.5 py-[9px] text-[13px] font-medium leading-[18px] text-[var(--color-text-primary)] transition-colors',
                  on
                    ? 'border-[var(--color-brand-primary)] bg-[var(--menu-badge-bg)]'
                    : 'border-[var(--color-border-subtle)] hover:bg-[var(--color-page-bg)]',
                )}
              >
                {r.label}
              </button>
            )
          }}
        </Repeat>
      </div>

      <label className="flex w-full cursor-text flex-col gap-1 rounded-[12px] bg-[var(--menu-kbd-bg)] px-3.5 py-3 text-[13px] leading-[18px]">
        <span className="font-medium text-[var(--color-text-primary)]">Add a note (optional)</span>
        <textarea
          rows={1}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="e.g. We’re paying by transfer"
          className="field-sizing-content resize-none bg-transparent text-[var(--color-text-primary)] outline-none placeholder:text-[var(--color-text-muted)]"
        />
      </label>

      <Show when={!!error}>
        <p role="alert" className="w-full text-[13px] leading-[18px] text-[var(--color-text-danger)]">
          {error}
        </p>
      </Show>

      <PrimaryButton onClick={() => onSubmit(reasonId, note.trim())} icon>
        Call waiter
      </PrimaryButton>
    </>
  )
}

// @figma-node 2036:1386 — Guest · Call waiter · reason sheet (mobile overlay on Menu/Browse)
export function CallWaiterSheet(props: Readonly<CallFormProps>) {
  return (
    <BottomSheet label="Call a waiter" onClose={props.onClose}>
      <CallWaiterForm {...props} />
    </BottomSheet>
  )
}

// @figma-node 2036:1386 — Guest · Call waiter · reason (web modal; design origin is the mobile reason sheet, no distinct web frame)
export function CallWaiterModal(props: Readonly<CallFormProps>) {
  return (
    <CenteredModal label="Call a waiter" onClose={props.onClose} className="max-w-[420px]">
      <div className="flex flex-col items-center gap-5 p-5 pb-6">
        <CallWaiterForm {...props} />
      </div>
    </CenteredModal>
  )
}

/* ── Buttons ─────────────────────────────────────────────────────── */

function PrimaryButton({
  children,
  onClick,
  icon,
}: Readonly<{ children: ReactNode; onClick: () => void; icon?: boolean }>) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex w-full items-center justify-center gap-2 rounded-full bg-[var(--color-brand-primary)] px-5 py-[15px] text-[15px] font-semibold leading-5 text-white transition-colors hover:bg-[var(--color-brand-primary-hover)] active:scale-[0.99]"
    >
      <Show when={!!icon}>
        <img alt="" src={bellWhiteUrl} width={18} height={18} />
      </Show>
      {children}
    </button>
  )
}

function SecondaryButton({ children, onClick }: Readonly<{ children: ReactNode; onClick: () => void }>) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex w-full items-center justify-center rounded-full border border-[var(--color-border-subtle)] px-5 py-[15px] text-[15px] font-semibold leading-5 text-[var(--color-text-primary)] transition-colors hover:bg-[var(--color-page-bg)]"
    >
      {children}
    </button>
  )
}

/* ── Waiter status ───────────────────────────────────────────────── */

const RING_R = 66.5
const RING_C = 2 * Math.PI * RING_R

function Countdown({ call }: Readonly<{ call: WaiterCall }>) {
  const { phase, elapsedSeconds, estimateSeconds } = call
  const full = phase === 'late' || phase === 'arrived'
  const progress = full ? 1 : Math.min(elapsedSeconds / Math.max(estimateSeconds, 1), 1)
  const stroke =
    phase === 'late' ? '#B54708' : phase === 'arrived' ? '#157F3D' : 'var(--color-brand-primary)'

  return (
    <div className="relative size-[140px] shrink-0">
      <svg width="140" height="140" viewBox="0 0 140 140" className="absolute inset-0 -rotate-90" aria-hidden="true">
        <circle cx="70" cy="70" r={RING_R} fill="none" stroke="var(--color-border-subtle)" strokeWidth="7" />
        <circle
          cx="70"
          cy="70"
          r={RING_R}
          fill="none"
          stroke={stroke}
          strokeWidth="7"
          strokeDasharray={RING_C}
          strokeDashoffset={RING_C * (1 - progress)}
          className="transition-[stroke-dashoffset,stroke] duration-100 ease-linear"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center whitespace-nowrap" aria-live="off">
        {phase === 'arrived' ? (
          <span className="flex size-14 items-center justify-center rounded-[28px] bg-[#157f3d] motion-safe:animate-[menu-pop-in_320ms_cubic-bezier(0.2,1.4,0.4,1)]">
            <img alt="" src={checkLgUrl} width={28} height={28} />
          </span>
        ) : phase === 'late' ? (
          <>
            <span className="text-[28px] font-semibold leading-[34px] tabular-nums text-[#8a3c07]">
              +{formatClock(elapsedSeconds - estimateSeconds)}
            </span>
            <span className="text-[12px] leading-4 text-[var(--color-text-muted)]">over estimate</span>
          </>
        ) : (
          <>
            <span className="text-[34px] font-semibold leading-10 tabular-nums text-[var(--color-text-primary)]">
              {formatClock(estimateSeconds - elapsedSeconds)}
            </span>
            <span className="text-[12px] leading-4 text-[var(--color-text-muted)]">est. arrival</span>
          </>
        )}
      </div>
    </div>
  )
}

type StepState = 'done' | 'active' | 'pending'
type Step = { id: string; state: StepState; title: string; hint?: string }

function StatusStep({ step }: Readonly<{ step: Step }>) {
  return (
    <li className="flex h-10 w-full items-start gap-3">
      {step.state === 'done' && (
        <span className="flex size-6 shrink-0 items-center justify-center rounded-xl bg-[#157f3d] motion-safe:animate-[menu-pop-in_240ms_ease-out]">
          <img alt="" src={checkSmUrl} width={14} height={14} />
        </span>
      )}
      {step.state === 'active' && <img alt="" src={stepActiveUrl} width={24} height={24} className="shrink-0" />}
      {step.state === 'pending' && (
        <span className="size-6 shrink-0 rounded-xl border-[1.5px] border-[var(--color-border-subtle)]" />
      )}
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span
          className={cn(
            'text-[14px] font-medium leading-5',
            step.state === 'pending' ? 'text-[var(--color-text-muted)]' : 'text-[var(--color-text-primary)]',
          )}
        >
          {step.title}
        </span>
        <Show when={!!step.hint}>
          <span className="text-[12px] leading-4 text-[var(--color-text-muted)]">{step.hint}</span>
        </Show>
      </span>
    </li>
  )
}

type StatusProps = {
  call: WaiterCall
  table: string
  reason?: CallReason
  onClose: () => void
  onCancel: () => void
  onCallAgain: () => void
  onDone: () => void
}

// @figma-node 2036:1737 — Guest · Waiter status (overlay on Menu/Browse). States: finding 2036:1737,
//   on-the-way mobile 2036:2087 / web 2036:5542, arrived 2036:2437, taking-longer 2036:2782.
export function WaiterStatusModal({
  call,
  table,
  reason,
  onClose,
  onCancel,
  onCallAgain,
  onDone,
}: Readonly<StatusProps>) {
  const { phase } = call
  const sent = formatTimeOfDay(call.sentAt)

  const copy: Record<Exclude<typeof phase, 'idle'>, { title: string; body: string }> = {
    finding: {
      title: 'Finding you a waiter',
      body: 'Your request is with the floor team. Keep browsing, we’ll update you here.',
    },
    onTheWay: {
      title: 'A waiter is on the way',
      body: `Someone from the floor is heading over to ${table}.`,
    },
    late: { title: 'Taking longer than usual', body: 'It’s a busy evening on the floor.' },
    arrived: {
      title: 'Request complete',
      body: 'Need anything else? You can call again any time.',
    },
  }

  const steps: Step[] =
    phase === 'finding'
      ? [
          { id: 'sent', state: 'done', title: 'Request sent', hint: sent },
          { id: 'waiting', state: 'active', title: 'Waiting for a waiter', hint: 'Usually under 30 seconds' },
          { id: 'way', state: 'pending', title: 'On the way' },
        ]
      : [
          { id: 'sent', state: 'done', title: 'Request sent', hint: sent },
          { id: 'accepted', state: 'done', title: 'Accepted', hint: undefined },
          { id: 'way', state: 'active', title: 'On the way', hint: `Heading to ${table}` },
        ]

  if (phase === 'idle') return null
  const { title, body } = copy[phase]

  return (
    <CenteredModal
      label="Waiter status"
      onClose={onClose}
      className="max-w-[400px] shadow-[0px_24px_48px_-12px_rgba(0,0,0,0.25)] md:max-w-[400px]"
    >
      <div className="flex flex-col items-center gap-5 p-5">
        <div className="flex w-full items-center justify-between">
          <span className="flex items-center gap-1.5 rounded-full bg-[var(--menu-nav-active)] px-2.5 py-1.5 text-[12px] font-medium leading-4 text-[var(--color-text-muted)]">
            <img alt="" src={bellMutedUrl} width={14} height={14} />
            {table} · {reason?.label ?? 'Waiter call'}
          </span>
          <CloseButton onClick={onClose} label="Hide status" />
        </div>

        <Countdown call={call} />

        <div
          key={phase}
          aria-live="polite"
          className="flex w-full flex-col items-center gap-1.5 text-center motion-safe:animate-[menu-rise-in_320ms_ease-out]"
        >
          <h2 className={cn(DISPLAY, 'text-[26px] leading-[30px] text-[var(--color-text-primary)]')}>{title}</h2>
          <p className="text-[13px] leading-[18px] text-[var(--color-text-muted)]">{body}</p>
        </div>

        <Show when={phase === 'finding' || phase === 'onTheWay'}>
          <ol className="flex w-full flex-col gap-3.5 rounded-2xl bg-[var(--color-page-bg)] p-4">
            <Repeat each={steps}>{(s) => <StatusStep key={s.id} step={s} />}</Repeat>
          </ol>
        </Show>

        <Show when={phase === 'late'}>
          <div className="flex w-full items-start gap-2.5 rounded-[14px] border border-[#f7ddb0] bg-[#fef6e7] px-3.5 py-3 motion-safe:animate-[menu-rise-in_320ms_ease-out]">
            <img alt="" src={alertUrl} width={18} height={18} className="shrink-0" />
            <p className="flex-1 text-[13px] leading-[18px] text-[#8a3c07]">
              We’ve flagged {table} to the manager on duty so someone gets to you soon.
            </p>
          </div>
        </Show>

        <div className="flex w-full flex-col gap-2.5">
          <Show when={phase === 'late'}>
            <PrimaryButton onClick={onCallAgain} icon>
              Call again
            </PrimaryButton>
          </Show>
          {phase === 'arrived' ? (
            <PrimaryButton onClick={onDone}>Done</PrimaryButton>
          ) : (
            <SecondaryButton onClick={onCancel}>Cancel request</SecondaryButton>
          )}
        </div>
      </div>
    </CenteredModal>
  )
}
