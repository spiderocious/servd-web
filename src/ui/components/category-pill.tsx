import { cn } from '@shared/utils/cn'

interface CategoryPillProps {
  label: string
  active?: boolean
  onClick?: () => void
  className?: string
}

export function CategoryPill({
  label,
  active = false,
  onClick,
  className,
}: Readonly<CategoryPillProps>) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'inline-flex items-center h-[34px] px-4 rounded-pill text-[14px] leading-5 font-medium whitespace-nowrap transition-colors',
        active
          ? 'bg-[var(--color-brand-primary)] text-white'
          : 'bg-[var(--color-panel-bg)] text-[var(--color-text-primary)] border border-[var(--color-border-subtle)] hover:bg-[var(--color-page-bg)]',
        className,
      )}
    >
      {label}
    </button>
  )
}

interface CategoryPillRowProps {
  categories: string[]
  active: string
  onSelect: (cat: string) => void
  className?: string
}

export function CategoryPillRow({
  categories,
  active,
  onSelect,
  className,
}: Readonly<CategoryPillRowProps>) {
  return (
    <div className={cn('flex gap-2 overflow-x-auto scrollbar-none pb-0.5', className)}>
      {categories.map((cat) => (
        <CategoryPill
          key={cat}
          label={cat}
          active={cat === active}
          onClick={() => onSelect(cat)}
        />
      ))}
    </div>
  )
}
