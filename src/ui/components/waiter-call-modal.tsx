import { X, Bell, Check } from '@icons'
import { cn } from '@shared/utils/cn'

type WaiterCallState = 'finding' | 'on_the_way' | 'arrived'

interface StatusStep {
  label: string
  subtitle?: string
  state: 'done' | 'active' | 'pending'
}

interface WaiterCallModalProps {
  callState: WaiterCallState
  reason?: string
  tableLabel?: string
  etaSeconds?: number
  etaTotalSeconds?: number
  steps?: StatusStep[]
  onCancel?: () => void
  onClose?: () => void
  className?: string
}

function formatEta(secs: number): string {
  const m = Math.floor(secs / 60)
  const s = secs % 60
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}

const DEFAULT_STEPS: StatusStep[] = [
  { label: 'Request sent', subtitle: '12:31 pm', state: 'done' },
  { label: 'Waiting for a waiter', subtitle: 'Usually under 30 seconds', state: 'active' },
  { label: 'On the way', state: 'pending' },
  { label: 'At your table', state: 'pending' },
]

const STATE_TITLES: Record<WaiterCallState, string> = {
  finding: 'Finding you a waiter',
  on_the_way: 'Waiter is on the way',
  arrived: 'Waiter has arrived',
}

// ETA ring — 140×140px SVG (Figma: Track + Progress arcs)
function EtaRing({ seconds, totalSeconds }: { seconds: number; totalSeconds: number }) {
  const r = 60
  const cx = 70
  const cy = 70
  const circumference = 2 * Math.PI * r
  // Progress goes from full → empty as seconds decrease
  const progress = totalSeconds > 0 ? seconds / totalSeconds : 0.8
  const dashOffset = circumference * (1 - progress)

  return (
    <div className="relative shrink-0 size-[140px]">
      <svg
        width="140"
        height="140"
        viewBox="0 0 140 140"
        className="absolute inset-0 -rotate-90"
        aria-hidden="true"
      >
        {/* Track */}
        <circle
          cx={cx} cy={cy} r={r}
          fill="none"
          stroke="var(--color-border-subtle)"
          strokeWidth="6"
        />
        {/* Progress arc */}
        <circle
          cx={cx} cy={cy} r={r}
          fill="none"
          stroke="var(--color-brand-primary)"
          strokeWidth="6"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
        />
      </svg>
      {/* Inner time text */}
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-[34px] leading-[40px] font-semibold text-[var(--color-text-primary)] tabular-nums">
          {formatEta(seconds)}
        </span>
        <span className="text-[12px] leading-4 text-[var(--color-text-muted)]">est. arrival</span>
      </div>
    </div>
  )
}

export function WaiterCallModal({
  callState,
  reason,
  tableLabel,
  etaSeconds = 158,
  etaTotalSeconds = 180,
  steps = DEFAULT_STEPS,
  onCancel,
  onClose,
  className,
}: Readonly<WaiterCallModalProps>) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      className={cn(
        // Figma: gap-20px, p-20px, rounded-24px, panel-bg, shadow
        'flex flex-col gap-[20px] items-center bg-[var(--color-panel-bg)] rounded-[24px] p-[20px] w-full max-w-sm shadow-[0px_24px_48px_-12px_rgba(0,0,0,0.25)]',
        className,
      )}
    >
      {/* Top bar */}
      <div className="flex items-center justify-between w-full">
        {tableLabel || reason ? (
          <div className="flex items-center gap-[6px] px-[10px] py-[6px] bg-[#e4e4e1] rounded-pill">
            <Bell size={14} className="text-[var(--color-text-muted)] shrink-0" aria-hidden="true" />
            <span className="text-[12px] leading-4 font-medium text-[var(--color-text-muted)] whitespace-nowrap">
              {tableLabel}{reason ? ` · ${reason}` : ''}
            </span>
          </div>
        ) : <div />}
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="shrink-0 w-[32px] h-[32px] flex items-center justify-center rounded-[16px] bg-[#e4e4e1] text-[var(--color-text-muted)] hover:bg-[#d8d6d2] transition-colors"
          >
            <X size={16} />
          </button>
        )}
      </div>

      {/* ETA countdown ring — 140×140px */}
      <EtaRing seconds={etaSeconds} totalSeconds={etaTotalSeconds} />

      {/* Headline — Staatliches 26px, centered, gap-6 */}
      <div className="flex flex-col gap-[6px] items-center text-center w-full">
        <h2
          className="text-[26px] leading-[30px] text-[var(--color-text-primary)]"
          style={{ fontFamily: 'var(--font-display)' }}
        >
          {STATE_TITLES[callState]}
        </h2>
        <p className="text-[13px] leading-[18px] font-normal text-[var(--color-text-muted)]">
          Your request is with the floor team. Keep browsing, we&apos;ll update you here.
        </p>
      </div>

      {/* Steps — page-bg bg, p-16px, rounded-16px, gap-14px */}
      <div className="flex flex-col gap-[14px] p-[16px] bg-[var(--color-page-bg)] rounded-[16px] w-full">
        {steps.map((step) => (
          <div key={step.label} className="flex items-start gap-[12px] h-[40px]">
            {/* Indicator — 24×24, rounded-[12px] */}
            <div
              className={cn(
                'shrink-0 w-[24px] h-[24px] rounded-[12px] flex items-center justify-center',
                step.state === 'done'
                  ? 'bg-[var(--color-positive-fg)]'
                  : step.state === 'active'
                  ? 'border-[2px] border-[var(--color-brand-primary)] bg-[var(--color-brand-primary-muted)]'
                  : 'border-[1.5px] border-[var(--color-border-subtle)]',
              )}
            >
              {step.state === 'done' && <Check size={12} className="text-white" />}
              {step.state === 'active' && (
                <div className="w-[8px] h-[8px] rounded-full bg-[var(--color-brand-primary)]" />
              )}
            </div>

            {/* Text */}
            <div className="flex flex-col gap-[2px] min-w-0">
              <p className={cn(
                'text-[14px] leading-5',
                step.state === 'pending'
                  ? 'font-medium text-[var(--color-text-muted)]'
                  : 'font-medium text-[var(--color-text-primary)]',
              )}>
                {step.label}
              </p>
              {step.subtitle && step.state !== 'pending' && (
                <p className="text-[12px] leading-4 font-normal text-[var(--color-text-muted)]">
                  {step.subtitle}
                </p>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Cancel button — full-width pill, px-20 py-15, text-15 semibold */}
      {onCancel && (
        <div className="w-full">
          <button
            type="button"
            onClick={onCancel}
            className="w-full flex items-center justify-center px-[20px] py-[15px] rounded-pill border border-[var(--color-border-subtle)] text-[15px] leading-5 font-semibold text-[var(--color-text-primary)] hover:bg-[var(--color-page-bg)] transition-colors"
          >
            Cancel request
          </button>
        </div>
      )}
    </div>
  )
}
