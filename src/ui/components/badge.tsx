import { cn } from '@shared/utils/cn'
import type { HTMLAttributes } from 'react'

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: 'default' | 'positive' | 'warning' | 'negative' | 'info' | 'brand'
  size?: 'sm' | 'md'
}

export function Badge({
  variant = 'default',
  size = 'md',
  className,
  children,
  ...rest
}: Readonly<BadgeProps>) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-pill font-medium',
        size === 'md' && 'px-2.5 py-[3px] text-[12px] leading-[16px]',
        size === 'sm' && 'px-2 py-[2px] text-[11px] leading-[14px]',
        variant === 'default' && 'bg-[var(--color-page-bg)] text-[var(--color-text-muted)] border border-[var(--color-border-subtle)]',
        variant === 'positive' && 'bg-[var(--color-positive-bg)] text-[var(--color-positive-fg)] border border-[var(--color-positive-border)]',
        variant === 'warning' && 'bg-[var(--color-warning-bg)] text-[var(--color-warning-fg)] border border-[var(--color-warning-border)]',
        variant === 'negative' && 'bg-[var(--color-negative-bg)] text-[var(--color-negative-fg)] border border-[var(--color-negative-border)]',
        variant === 'info' && 'bg-[var(--color-info-bg)] text-[var(--color-info-fg)] border border-[var(--color-info-border)]',
        variant === 'brand' && 'bg-[var(--color-brand-muted)] text-[var(--color-brand-primary)] border border-[var(--color-brand-muted)]',
        className,
      )}
      {...rest}
    >
      {children}
    </span>
  )
}
