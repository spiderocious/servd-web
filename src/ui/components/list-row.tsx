import { ChevronRight } from '@icons'
import { cn } from '@shared/utils/cn'
import type { ReactNode } from 'react'

interface ListRowProps {
  leading?: ReactNode
  title: string
  subtitle?: string
  value?: ReactNode
  meta?: ReactNode
  onClick?: () => void
  className?: string
}

export function ListRow({
  leading,
  title,
  subtitle,
  value,
  meta,
  onClick,
  className,
}: Readonly<ListRowProps>) {
  const Tag = onClick ? 'button' : 'div'

  return (
    <Tag
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      className={cn(
        'flex items-center gap-3 w-full h-16 px-4 bg-[var(--color-panel-bg)] border-b border-[var(--color-border-subtle)] last:border-b-0 text-left',
        onClick && 'hover:bg-[var(--color-page-bg)] transition-colors',
        className,
      )}
    >
      {leading && (
        <div className="shrink-0">{leading}</div>
      )}

      <div className="flex-1 min-w-0">
        <p className="text-[15px] leading-5 font-medium text-[var(--color-text-primary)] truncate">{title}</p>
        {subtitle && (
          <p className="text-[13px] leading-[18px] text-[var(--color-text-muted)] truncate">{subtitle}</p>
        )}
      </div>

      {(value !== undefined || meta !== undefined) && (
        <div className="shrink-0 text-right flex flex-col items-end gap-0.5">
          {value !== undefined && (
            <span className="text-[15px] leading-5 font-semibold text-[var(--color-text-primary)]">{value}</span>
          )}
          {meta !== undefined && (
            <span className="text-[13px] leading-[18px] text-[var(--color-text-muted)]">{meta}</span>
          )}
        </div>
      )}

      {onClick && (
        <ChevronRight size={16} className="shrink-0 text-[var(--color-text-muted)]" />
      )}
    </Tag>
  )
}
