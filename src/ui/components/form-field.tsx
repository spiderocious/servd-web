import { cn } from '@shared/utils/cn'
import type { ReactNode } from 'react'

export interface FormFieldProps {
  label: string
  htmlFor?: string
  error?: string
  hint?: string
  required?: boolean
  className?: string
  children: ReactNode
}

export function FormField({
  label,
  htmlFor,
  error,
  hint,
  required,
  className,
  children,
}: Readonly<FormFieldProps>) {
  const errorId = htmlFor ? `${htmlFor}-error` : undefined
  const hintId  = htmlFor ? `${htmlFor}-hint`  : undefined

  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      {/* Label — 14/20 Medium, text-primary */}
      <label
        htmlFor={htmlFor}
        className="text-[14px] leading-5 font-medium text-[var(--color-text-primary)]"
      >
        {label}
        {required && <span className="ml-0.5 text-[var(--color-negative-fg)]" aria-hidden="true">*</span>}
      </label>

      {children}

      {hint && !error && (
        <p id={hintId} className="text-[12px] leading-4 text-[var(--color-text-muted)]">
          {hint}
        </p>
      )}

      {error && (
        <p
          id={errorId}
          role="alert"
          className="text-[12px] leading-4 text-[var(--color-negative-fg)]"
        >
          {error}
        </p>
      )}
    </div>
  )
}
