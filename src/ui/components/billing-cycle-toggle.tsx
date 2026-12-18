import { cn } from '@shared/utils/cn'

type BillingCycle = 'monthly' | 'quarterly' | 'annually'

interface BillingCycleToggleProps {
  value: BillingCycle
  onChange: (value: BillingCycle) => void
  className?: string
}

const OPTIONS: { id: BillingCycle; label: string }[] = [
  { id: 'monthly', label: 'Monthly' },
  { id: 'quarterly', label: 'Quarterly' },
  { id: 'annually', label: 'Annually' },
]

export function BillingCycleToggle({
  value,
  onChange,
  className,
}: Readonly<BillingCycleToggleProps>) {
  return (
    <div className={cn('inline-flex items-center h-[46px] p-1 bg-[var(--color-page-bg)] rounded-pill border border-[var(--color-border-subtle)]', className)}>
      {OPTIONS.map((opt) => (
        <button
          key={opt.id}
          type="button"
          onClick={() => onChange(opt.id)}
          className={cn(
            'relative inline-flex items-center gap-1.5 h-full px-5 rounded-pill text-[14px] leading-5 font-medium transition-all',
            value === opt.id
              ? 'bg-[var(--color-brand-primary)] text-white'
              : 'text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)]',
          )}
        >
          {opt.label}
          {opt.id === 'annually' && (
            <span className="inline-flex items-center h-5 px-1.5 rounded-full bg-[var(--color-positive-bg)] text-[var(--color-positive-fg)] text-[11px] font-semibold leading-none whitespace-nowrap">
              2 months free
            </span>
          )}
        </button>
      ))}
    </div>
  )
}
