import { cn } from '@shared/utils/cn'

export interface SwitchProps {
  checked: boolean
  onCheckedChange: (checked: boolean) => void
  id?: string
  label?: string
  disabled?: boolean
  'aria-label'?: string
  className?: string
}

export function Switch({
  checked,
  onCheckedChange,
  id,
  label,
  disabled = false,
  'aria-label': ariaLabel,
  className,
}: Readonly<SwitchProps>) {
  const control = (
    <button
      id={id}
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label ? undefined : ariaLabel}
      disabled={disabled}
      onClick={(e) => {
        // Switches often sit inside clickable table rows.
        e.stopPropagation()
        onCheckedChange(!checked)
      }}
      className={cn(
        'relative block shrink-0 w-[36px] h-[20px] rounded-full transition-colors',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-border-focus)] focus-visible:ring-offset-2',
        'disabled:opacity-50 disabled:cursor-not-allowed',
        checked ? 'bg-[var(--color-brand-primary)]' : 'bg-[var(--color-border-subtle)]',
        !label && className,
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          'absolute top-[3px] left-[3px] size-[14px] rounded-full bg-white transition-transform',
          checked && 'translate-x-[16px]',
        )}
      />
    </button>
  )

  if (!label) return control

  return (
    <div className={cn('inline-flex items-center gap-3', className)}>
      {control}
      <label
        htmlFor={id}
        className={cn(
          'text-[14px] leading-5 text-[var(--color-text-primary)]',
          disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer',
        )}
      >
        {label}
      </label>
    </div>
  )
}
