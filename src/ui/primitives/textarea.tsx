import { cn } from '@shared/utils/cn'
import type { TextareaHTMLAttributes } from 'react'

export interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  error?: string
}

export function Textarea({ error, className, id, ...rest }: Readonly<TextareaProps>) {
  return (
    <textarea
      id={id}
      aria-invalid={error ? true : undefined}
      aria-describedby={error && id ? `${id}-error` : undefined}
      className={cn(
        'w-full px-3 py-2.5 rounded-input bg-[var(--color-panel-bg)]',
        'border border-[var(--color-border-subtle)] text-[var(--color-text-primary)]',
        'text-[14px] leading-5 placeholder:text-[var(--color-text-muted)]',
        'resize-y min-h-[80px] transition-colors outline-none',
        'focus:border-[var(--color-border-focus)] focus:ring-1 focus:ring-[var(--color-border-focus)]',
        'disabled:opacity-50 disabled:cursor-not-allowed',
        error && 'border-[var(--color-negative-fg)] focus:border-[var(--color-negative-fg)] focus:ring-[var(--color-negative-fg)]',
        className,
      )}
      {...rest}
    />
  )
}
