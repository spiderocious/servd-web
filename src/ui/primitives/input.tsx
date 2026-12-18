import { cn } from '@shared/utils/cn'
import type { InputHTMLAttributes, ReactNode } from 'react'

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  error?: string
  leftElement?: ReactNode
  rightElement?: ReactNode
}

export function Input({
  error,
  leftElement,
  rightElement,
  className,
  id,
  ...rest
}: Readonly<InputProps>) {
  return (
    <div className="relative flex items-center">
      {leftElement && (
        <div className="absolute left-3 flex items-center pointer-events-none text-[var(--color-text-muted)]">
          {leftElement}
        </div>
      )}
      <input
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={error && id ? `${id}-error` : undefined}
        className={cn(
          'w-full h-10 px-3 rounded-input bg-[var(--color-panel-bg)]',
          'border border-[var(--color-border-subtle)] text-[var(--color-text-primary)]',
          'text-[14px] leading-5 placeholder:text-[var(--color-text-muted)]',
          'transition-colors outline-none',
          'focus:border-[var(--color-border-focus)] focus:ring-1 focus:ring-[var(--color-border-focus)]',
          'disabled:opacity-50 disabled:cursor-not-allowed',
          error && 'border-[var(--color-negative-fg)] focus:border-[var(--color-negative-fg)] focus:ring-[var(--color-negative-fg)]',
          leftElement && 'pl-10',
          rightElement && 'pr-10',
          className,
        )}
        {...rest}
      />
      {rightElement && (
        <div className="absolute right-3 flex items-center text-[var(--color-text-muted)]">
          {rightElement}
        </div>
      )}
    </div>
  )
}
