import { cn } from '@shared/utils/cn'

type LoginMethod = 'email' | 'phone'

interface LoginMethodToggleProps {
  value: LoginMethod
  onChange: (value: LoginMethod) => void
  className?: string
}

export function LoginMethodToggle({
  value,
  onChange,
  className,
}: Readonly<LoginMethodToggleProps>) {
  return (
    <div className={cn('flex items-center h-[44px] p-[4px] gap-[4px] bg-[var(--color-page-bg)] rounded-pill', className)}>
      {(['email', 'phone'] as LoginMethod[]).map((method) => (
        <button
          key={method}
          type="button"
          onClick={() => onChange(method)}
          className={cn(
            'flex-1 h-full rounded-pill text-[14px] leading-5 transition-all',
            value === method
              ? 'bg-[var(--color-panel-bg)] text-[var(--color-text-primary)] font-semibold shadow-[0_1px_3px_rgba(0,0,0,0.06)]'
              : 'text-[var(--color-text-muted)] font-medium hover:text-[var(--color-text-primary)]',
          )}
        >
          {method === 'email' ? 'Email' : 'Phone number'}
        </button>
      ))}
    </div>
  )
}
