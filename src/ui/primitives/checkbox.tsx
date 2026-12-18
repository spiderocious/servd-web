import { cn } from '@shared/utils/cn'
import { Check } from '@icons'
import type { InputHTMLAttributes, ReactNode } from 'react'

export interface CheckboxProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> {
  label?: ReactNode
  error?: string
}

export function Checkbox({ label, error, className, id, ...rest }: Readonly<CheckboxProps>) {
  return (
    <label
      htmlFor={id}
      className={cn(
        'inline-flex items-start gap-2.5 cursor-pointer',
        rest.disabled && 'opacity-50 cursor-not-allowed',
        className,
      )}
    >
      <span className="relative mt-0.5 flex-shrink-0 group">
        <input
          type="checkbox"
          id={id}
          className="peer sr-only"
          aria-invalid={error ? true : undefined}
          {...rest}
        />
        <span
          className={cn(
            'flex h-4 w-4 items-center justify-center rounded-[4px]',
            'border border-[var(--color-border-strong)] bg-[var(--color-panel-bg)]',
            'transition-colors',
            'peer-checked:bg-[var(--color-brand-primary)] peer-checked:border-[var(--color-brand-primary)]',
            'peer-focus-visible:ring-2 peer-focus-visible:ring-[var(--color-border-focus)] peer-focus-visible:ring-offset-1',
            error && 'border-[var(--color-negative-fg)]',
          )}
        >
          <Check size={10} className="text-white opacity-0 transition-opacity group-has-checked:opacity-100" />
        </span>
      </span>
      {label && (
        <span className="text-[14px] leading-5 text-[var(--color-text-primary)]">{label}</span>
      )}
    </label>
  )
}
