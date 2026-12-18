import { cn } from '@shared/utils/cn'
import type { ReactNode } from 'react'

export interface WaiterTabItem {
  id: string
  label: string
  icon: ReactNode
  badge?: number
}

export interface WaiterTabBarProps {
  tabs: WaiterTabItem[]
  activeTab: string
  onTabChange: (id: string) => void
  className?: string
}

export function WaiterTabBar({
  tabs,
  activeTab,
  onTabChange,
  className,
}: Readonly<WaiterTabBarProps>) {
  return (
    <nav
      aria-label="Main navigation"
      className={cn(
        'flex items-stretch bg-[var(--color-panel-bg)] border-t border-[var(--color-border-subtle)]',
        'h-[60px] px-2',
        className,
      )}
    >
      {tabs.map((tab) => {
        const isActive = tab.id === activeTab
        return (
          <button
            key={tab.id}
            type="button"
            onClick={() => onTabChange(tab.id)}
            aria-current={isActive ? 'page' : undefined}
            className={cn(
              'relative flex-1 flex flex-col items-center justify-center gap-0.5 pt-2 pb-1.5',
              'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--color-border-focus)]',
              'transition-colors',
            )}
          >
            <span
              className={cn(
                'relative flex items-center justify-center',
                isActive ? 'text-[var(--color-brand-primary)]' : 'text-[var(--color-text-muted)]',
              )}
              aria-hidden="true"
            >
              {tab.icon}
              {tab.badge !== undefined && tab.badge > 0 && (
                <span className="absolute -top-1.5 -right-2 min-w-[16px] h-4 px-1 rounded-pill bg-[var(--color-action-destructive)] text-white text-[10px] leading-4 font-semibold text-center">
                  {tab.badge > 99 ? '99+' : tab.badge}
                </span>
              )}
            </span>
            <span
              className={cn(
                'text-[11px] leading-[14px]',
                isActive
                  ? 'font-semibold text-[var(--color-brand-primary)]'
                  : 'font-normal text-[var(--color-text-muted)]',
              )}
            >
              {tab.label}
            </span>
          </button>
        )
      })}
    </nav>
  )
}
