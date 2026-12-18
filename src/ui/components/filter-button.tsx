import { SlidersHorizontal } from '@icons'
import { cn } from '@shared/utils/cn'

type FilterState = 'default' | 'open' | 'applied'

interface FilterButtonProps {
  state?: FilterState
  count?: number
  onClick?: () => void
  className?: string
}

export function FilterButton({
  state = 'default',
  count,
  onClick,
  className,
}: Readonly<FilterButtonProps>) {
  const isApplied = state === 'applied' && count && count > 0
  const isOpen = state === 'open'

  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'inline-flex items-center gap-1.5 h-[38px] px-3 rounded-pill border text-[14px] leading-5 font-medium transition-colors',
        isApplied
          ? 'bg-[var(--color-brand-primary)] border-[var(--color-brand-primary)] text-white'
          : isOpen
          ? 'bg-[var(--color-page-bg)] border-[var(--color-border-strong)] text-[var(--color-text-primary)]'
          : 'bg-[var(--color-panel-bg)] border-[var(--color-border-subtle)] text-[var(--color-text-primary)] hover:bg-[var(--color-page-bg)]',
        className,
      )}
    >
      <SlidersHorizontal size={15} />
      <span>Filters</span>
      {isApplied && (
        <span className="inline-flex items-center justify-center min-w-[20px] h-5 px-1 rounded-full bg-white text-[var(--color-brand-primary)] text-[12px] font-semibold leading-none">
          {count}
        </span>
      )}
    </button>
  )
}
