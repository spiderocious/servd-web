import { cn } from '@shared/utils/cn'
import type { ReactNode } from 'react'

interface AppearanceOptionProps {
  icon?: ReactNode
  label: string
  description?: string
  selected?: boolean
  onClick?: () => void
  className?: string
}

export function AppearanceOption({
  icon,
  label,
  description,
  selected = false,
  onClick,
  className,
}: Readonly<AppearanceOptionProps>) {
  return (
    <button
      type="button"
      onClick={onClick}
      role="radio"
      aria-checked={selected}
      className={cn(
        'flex items-center gap-3 w-full h-[60px] px-4 rounded-[var(--radius-card)] border text-left transition-colors',
        selected
          ? 'border-[var(--color-brand-primary)] bg-[var(--color-brand-primary-muted)]'
          : 'border-[var(--color-border-subtle)] bg-[var(--color-panel-bg)] hover:bg-[var(--color-page-bg)]',
        className,
      )}
    >
      {icon && (
        <span className="shrink-0 text-[var(--color-text-muted)]">{icon}</span>
      )}
      <div className="flex-1 min-w-0">
        <p className="text-[15px] leading-5 font-medium text-[var(--color-text-primary)]">{label}</p>
        {description && (
          <p className="text-[13px] leading-[18px] text-[var(--color-text-muted)] truncate">{description}</p>
        )}
      </div>
      {/* Radio indicator */}
      <div
        className={cn(
          'shrink-0 w-5 h-5 rounded-full border-2 flex items-center justify-center',
          selected
            ? 'border-[var(--color-brand-primary)]'
            : 'border-[var(--color-border-strong)]',
        )}
      >
        {selected && (
          <div className="w-2.5 h-2.5 rounded-full bg-[var(--color-brand-primary)]" />
        )}
      </div>
    </button>
  )
}
