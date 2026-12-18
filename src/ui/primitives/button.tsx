import { cn } from '@shared/utils/cn'
import { Loader2 } from '@icons'
import type { ButtonHTMLAttributes, ReactNode } from 'react'

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost'
  size?: 'md' | 'sm'
  loading?: boolean
  leftIcon?: ReactNode
  rightIcon?: ReactNode
  fullWidth?: boolean
}

export function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  leftIcon,
  rightIcon,
  fullWidth = false,
  disabled,
  className,
  children,
  ...rest
}: Readonly<ButtonProps>) {
  const isDisabled = disabled ?? loading

  return (
    <button
      disabled={isDisabled}
      aria-busy={loading}
      className={cn(
        'inline-flex items-center justify-center gap-[6px] rounded-pill font-semibold transition-colors',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-border-focus)] focus-visible:ring-offset-2',
        'disabled:opacity-50 disabled:cursor-not-allowed',
        size === 'md' && 'px-4 py-[9px] text-[14px] leading-5 h-[38px]',
        size === 'sm' && 'px-3 py-[7px] text-[13px] leading-[18px] h-8',
        variant === 'primary' && [
          'bg-[var(--color-brand-primary)] text-white',
          'hover:bg-[var(--color-brand-primary-hover)] active:bg-[var(--color-brand-primary-hover)]',
        ],
        variant === 'secondary' && [
          'bg-transparent text-[var(--color-text-primary)] border border-[var(--color-border-subtle)]',
          'hover:bg-[var(--color-action-secondary-hover)]',
        ],
        variant === 'danger' && [
          'bg-[var(--color-action-destructive)] text-white',
          'hover:bg-[var(--color-action-destructive-hover)]',
        ],
        variant === 'ghost' && [
          'bg-transparent text-[var(--color-text-primary)]',
          'hover:bg-[var(--color-action-ghost-hover)]',
        ],
        fullWidth && 'w-full',
        className,
      )}
      {...rest}
    >
      {loading ? (
        <Loader2 size={size === 'sm' ? 14 : 16} className="animate-spin" aria-hidden="true" />
      ) : leftIcon}
      {children}
      {!loading && rightIcon}
    </button>
  )
}
