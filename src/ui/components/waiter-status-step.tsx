import { Check } from '@icons'
import { cn } from '@shared/utils/cn'

type StepState = 'done' | 'active' | 'pending'

interface WaiterStatusStepProps {
  label: string
  subtitle?: string
  state: StepState
  className?: string
}

export function WaiterStatusStep({
  label,
  subtitle,
  state,
  className,
}: Readonly<WaiterStatusStepProps>) {
  return (
    <div className={cn('flex items-center gap-3 w-full h-10', className)}>
      <div
        className={cn(
          'shrink-0 w-6 h-6 rounded-full border-2 flex items-center justify-center',
          state === 'done'
            ? 'bg-[var(--color-positive-fg)] border-[var(--color-positive-fg)] text-white'
            : state === 'active'
            ? 'border-[var(--color-brand-primary)] bg-[var(--color-brand-primary-muted)]'
            : 'border-[var(--color-border-subtle)] bg-[var(--color-panel-bg)]',
        )}
      >
        {state === 'done' && <Check size={12} />}
        {state === 'active' && (
          <div className="w-2 h-2 rounded-full bg-[var(--color-brand-primary)]" />
        )}
      </div>

      <div className="flex-1 min-w-0">
        <p className={cn(
          'text-[14px] leading-5',
          state === 'pending'
            ? 'text-[var(--color-text-muted)]'
            : 'font-medium text-[var(--color-text-primary)]',
        )}>
          {label}
        </p>
        {subtitle && state !== 'pending' && (
          <p className="text-[12px] leading-4 text-[var(--color-text-muted)]">{subtitle}</p>
        )}
      </div>
    </div>
  )
}
