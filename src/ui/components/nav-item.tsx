import { cn } from '@shared/utils/cn'
import type { HTMLAttributes, ReactNode } from 'react'

export interface NavItemProps extends HTMLAttributes<HTMLButtonElement> {
  icon: ReactNode
  label: string
  badge?: number
  state?: 'default' | 'hover' | 'active'
  collapsed?: boolean
  as?: 'button' | 'a'
  href?: string
}

export function NavItem({
  icon,
  label,
  badge,
  state = 'default',
  collapsed = false,
  as: Tag = 'button',
  href,
  className,
  ...rest
}: Readonly<NavItemProps>) {
  const isActive = state === 'active'

  const content = (
    <>
      <span
        className={cn(
          'flex-shrink-0 w-5 h-5',
          isActive ? 'text-[var(--color-brand-primary)]' : 'text-[var(--color-text-muted)]',
        )}
        aria-hidden="true"
      >
        {icon}
      </span>
      {!collapsed && (
        <span
          className={cn(
            'flex-1 text-left text-[14px] leading-5 font-medium truncate',
            isActive ? 'text-[var(--color-brand-primary)] font-semibold' : 'text-[var(--color-text-primary)]',
          )}
        >
          {label}
        </span>
      )}
      {badge !== undefined && badge > 0 && (
        <span className="flex-shrink-0 min-w-[20px] h-5 px-1.5 rounded-pill bg-[var(--color-brand-primary)] text-white text-[11px] leading-5 font-semibold text-center">
          {badge > 99 ? '99+' : badge}
        </span>
      )}
    </>
  )

  const sharedClass = cn(
    'flex items-center gap-3 w-full h-10 px-3 rounded-[10px] transition-colors',
    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-border-focus)]',
    isActive && 'bg-[var(--color-brand-muted)]',
    !isActive && 'hover:bg-[var(--color-action-ghost-hover)]',
    collapsed && 'justify-center px-2',
    className,
  )

  if (Tag === 'a' && href) {
    return (
      <a href={href} className={sharedClass} aria-current={isActive ? 'page' : undefined}>
        {content}
      </a>
    )
  }

  return (
    <button
      type="button"
      aria-pressed={isActive}
      className={sharedClass}
      {...(rest as HTMLAttributes<HTMLButtonElement>)}
    >
      {content}
    </button>
  )
}
