import { cn } from '@shared/utils/cn'

interface ResendTimerProps {
  secondsLeft: number
  onResend?: () => void
  className?: string
}

function formatTime(secs: number): string {
  const m = Math.floor(secs / 60)
  const s = secs % 60
  return `${m}:${String(s).padStart(2, '0')}`
}

export function ResendTimer({
  secondsLeft,
  onResend,
  className,
}: Readonly<ResendTimerProps>) {
  const canResend = secondsLeft <= 0

  return (
    <p className={cn('text-[14px] leading-5 text-[var(--color-text-muted)]', className)}>
      {canResend ? (
        <>
          Didn&apos;t get it?{' '}
          <button
            type="button"
            onClick={onResend}
            className="text-[var(--color-brand-primary)] font-medium hover:underline"
          >
            Resend code
          </button>
        </>
      ) : (
        <>Didn&apos;t get it? Resend in {formatTime(secondsLeft)}</>
      )}
    </p>
  )
}
