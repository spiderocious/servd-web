import { Check } from '@icons'
import { cn } from '@shared/utils/cn'

interface PlanCardProps {
  name: string
  price: string
  period?: string
  tagline: string
  tag?: string
  features: string[]
  ctaLabel?: string
  highlighted?: boolean
  selected?: boolean
  onSelect?: () => void
  className?: string
}

export function PlanCard({
  name,
  price,
  period = '/ year',
  tagline,
  tag,
  features,
  ctaLabel = 'Start free month',
  highlighted = false,
  selected = false,
  onSelect,
  className,
}: Readonly<PlanCardProps>) {
  return (
    <div
      className={cn(
        'flex flex-1 flex-col rounded-[14px] border bg-[var(--color-panel-bg)] overflow-hidden',
        highlighted || selected
          ? 'border-2 border-[var(--color-brand-primary)]'
          : 'border border-[var(--color-border-subtle)]',
        className,
      )}
    >
      <div
        className={cn(
          'flex flex-col gap-[8px] px-[22px] pt-[22px] pb-[20px] border-b border-[var(--color-border-subtle)]',
          highlighted && 'bg-[var(--color-brand-primary-muted)]',
        )}
      >
        <div className="flex items-center gap-[8px]">
          <p className="text-[16px] leading-6 font-medium text-[var(--color-text-primary)] tracking-[-0.1px]">{name}</p>
          {tag && (
            <span className="inline-flex items-start px-[7px] py-[2px] rounded-[6px] bg-[var(--color-page-bg)] text-[13px] leading-[18px] text-[var(--color-text-primary)] tracking-[-0.026px]">
              {tag}
            </span>
          )}
        </div>
        <div className="flex items-end gap-[6px] whitespace-nowrap">
          <span className="text-[28px] leading-[38px] font-medium text-[var(--color-text-primary)] tracking-[-0.56px]">{price}</span>
          <span className="text-[13px] leading-[18px] text-[var(--color-text-muted)] tracking-[-0.026px]">{period}</span>
        </div>
        <p className="text-[13px] leading-[18px] text-[var(--color-text-muted)] tracking-[-0.026px]">{tagline}</p>
        <button
          type="button"
          onClick={onSelect}
          className={cn(
            'flex items-center justify-center w-full px-4 py-[9px] rounded-pill text-[14px] leading-5 font-medium tracking-[-0.056px] transition-colors',
            highlighted
              ? 'bg-[var(--color-brand-primary)] text-white hover:bg-[var(--color-brand-primary-hover)]'
              : 'bg-[var(--color-panel-bg)] border border-[var(--color-border-subtle)] text-[var(--color-text-primary)] hover:bg-[var(--color-page-bg)]',
          )}
        >
          {selected ? 'Selected' : ctaLabel}
        </button>
      </div>

      <div className="flex flex-col gap-[10px] px-[22px] pt-[18px] pb-[22px]">
        <p className="text-[15px] leading-5 text-[var(--color-text-primary)] tracking-[-0.06px]">What&apos;s included</p>
        {features.map((f) => (
          <div key={f} className="flex items-center gap-[8px]">
            <Check size={16} className="shrink-0 text-[var(--color-positive-fg)]" />
            <span className="text-[14px] leading-5 text-[var(--color-text-primary)] tracking-[-0.056px]">{f}</span>
          </div>
        ))}
      </div>
    </div>
  )
}
