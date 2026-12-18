import { cn } from '@shared/utils/cn'
import { ChevronDown } from '@icons'
import type { SelectHTMLAttributes } from 'react'

export interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  error?: string
  placeholder?: string
}

export function Select({ error, placeholder, className, id, children, ...rest }: Readonly<SelectProps>) {
  return (
    <div className="relative">
      <select
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={error && id ? `${id}-error` : undefined}
        className={cn(
          'w-full h-10 pl-3 pr-9 rounded-input bg-[var(--color-panel-bg)] appearance-none',
          'border border-[var(--color-border-subtle)] text-[var(--color-text-primary)]',
          'text-[14px] leading-5 transition-colors outline-none',
          'focus:border-[var(--color-border-focus)] focus:ring-1 focus:ring-[var(--color-border-focus)]',
          'disabled:opacity-50 disabled:cursor-not-allowed',
          error && 'border-[var(--color-negative-fg)] focus:border-[var(--color-negative-fg)] focus:ring-[var(--color-negative-fg)]',
          className,
        )}
        {...rest}
      >
        {placeholder && (
          <option value="" disabled>
            {placeholder}
          </option>
        )}
        {children}
      </select>
      <ChevronDown
        size={16}
        className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[var(--color-text-muted)]"
        aria-hidden="true"
      />
    </div>
  )
}
