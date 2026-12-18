import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { cn } from '@shared/utils/cn'
import { ROUTES } from '@shared/constants/routes'

export type KitchenTab = 'orders' | 'menu' | 'dashboard'

interface KitchenShellProps {
  active: KitchenTab
  restaurantName: string
  branchName: string
  headerStats?: { avgPrepToday: string; servedToday: number; rightNowLate: number }
  children: React.ReactNode
}

const TABS: { id: KitchenTab; label: string }[] = [
  { id: 'orders', label: 'Orders' },
  { id: 'menu', label: 'Menu' },
  { id: 'dashboard', label: 'Dashboard' },
]

const TAB_ROUTES: Record<KitchenTab, string> = {
  orders: ROUTES.KITCHEN.DISPLAY.absPath,
  menu: ROUTES.KITCHEN.MENU.absPath,
  dashboard: ROUTES.KITCHEN.DASHBOARD.absPath,
}

function useClock() {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 30_000)
    return () => clearInterval(id)
  }, [])
  return now.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
}

function TabSwitcher({
  active,
  onNavigate,
  className,
}: Readonly<{ active: KitchenTab; onNavigate: (tab: KitchenTab) => void; className?: string }>) {
  return (
    <nav className={cn('flex items-center gap-[4px] p-[4px] rounded-[10px] bg-[var(--color-page-bg)]', className)} aria-label="Kitchen views">
      {TABS.map((tab) => (
        <button
          key={tab.id}
          type="button"
          onClick={() => onNavigate(tab.id)}
          aria-current={tab.id === active ? 'page' : undefined}
          className={cn(
            'h-[30px] px-[14px] rounded-[7px] text-[14px] leading-[18px] font-medium transition-colors flex-1 sm:flex-initial',
            tab.id === active
              ? 'bg-[var(--color-panel-bg)] text-[var(--color-text-primary)] shadow-[var(--shadow-1)]'
              : 'text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)]',
          )}
        >
          {tab.label}
        </button>
      ))}
    </nav>
  )
}

function HeaderStats({
  headerStats,
  className,
}: Readonly<{ headerStats: NonNullable<KitchenShellProps['headerStats']>; className?: string }>) {
  return (
    <div className={cn('flex items-center gap-[24px] shrink-0', className)}>
      <div className="flex flex-col items-end leading-none gap-[2px]">
        <span className="text-[16px] leading-[22px] font-semibold text-[var(--color-text-primary)] tabular-nums">
          {headerStats.avgPrepToday}
        </span>
        <span className="text-[11px] leading-[14px] text-[var(--color-text-muted)] whitespace-nowrap">avg prep today</span>
      </div>
      <div className="flex flex-col items-end leading-none gap-[2px]">
        <span className="text-[16px] leading-[22px] font-semibold text-[var(--color-text-primary)] tabular-nums">
          {headerStats.servedToday}
        </span>
        <span className="text-[11px] leading-[14px] text-[var(--color-text-muted)] whitespace-nowrap">served today</span>
      </div>
      <div className="flex flex-col items-end leading-none gap-[2px]">
        <span
          className={cn(
            'text-[16px] leading-[22px] font-semibold tabular-nums',
            headerStats.rightNowLate > 0 ? 'text-[var(--color-negative-fg)]' : 'text-[var(--color-text-primary)]',
          )}
        >
          {headerStats.rightNowLate} late
        </span>
        <span className="text-[11px] leading-[14px] text-[var(--color-text-muted)] whitespace-nowrap">right now</span>
      </div>
    </div>
  )
}

export function KitchenShell({
  active,
  restaurantName,
  branchName,
  headerStats,
  children,
}: Readonly<KitchenShellProps>) {
  const navigate = useNavigate()
  const clock = useClock()

  function goTo(tab: KitchenTab) {
    if (tab !== active) navigate(TAB_ROUTES[tab])
  }

  return (
    <div className="h-dvh flex flex-col bg-[var(--color-page-bg)] overflow-hidden">
      {/* Top bar — brand + tabs on desktop; brand + clock only on mobile */}
      <header className="shrink-0 bg-[var(--color-panel-bg)] border-b border-[var(--color-border-subtle)]">
        <div className="flex items-center gap-[20px] px-[16px] sm:px-[20px] h-[63px]">
          <div className="flex items-center gap-[12px] min-w-0">
            <div className="w-[28px] h-[28px] rounded-[8px] bg-[var(--color-brand-primary)] flex items-center justify-center shrink-0">
              <span className="text-[14px] font-bold text-white leading-none">P</span>
            </div>
            <div className="flex flex-col leading-none min-w-0">
              <span className="text-[15px] leading-[22px] font-semibold text-[var(--color-text-primary)]">Kitchen</span>
              <span className="text-[12px] leading-4 text-[var(--color-text-muted)] truncate">
                {restaurantName} · {branchName}
              </span>
            </div>
          </div>

          <TabSwitcher active={active} onNavigate={goTo} className="hidden sm:flex" />

          <div className="flex-1" />

          {headerStats && <HeaderStats headerStats={headerStats} className="hidden lg:flex" />}

          <span className="text-[14px] leading-5 text-[var(--color-text-muted)] tabular-nums shrink-0">
            {clock}
          </span>
        </div>

        {/* Mobile-only second row: full-width tabs + stats, stacked */}
        <div className="sm:hidden flex flex-col gap-3 px-[16px] py-3 border-t border-[var(--color-border-subtle)]">
          <TabSwitcher active={active} onNavigate={goTo} className="w-full" />
          {headerStats && (
            <div className="flex items-center justify-between">
              <div className="flex flex-col items-center leading-none gap-[6px] flex-1">
                <span className="text-[16px] leading-[22px] font-semibold text-[var(--color-text-primary)] tabular-nums">
                  {headerStats.avgPrepToday}
                </span>
                <span className="text-[11px] leading-[14px] text-[var(--color-text-muted)] whitespace-nowrap">avg prep today</span>
              </div>
              <div className="flex flex-col items-center leading-none gap-[6px] flex-1">
                <span className="text-[16px] leading-[22px] font-semibold text-[var(--color-text-primary)] tabular-nums">
                  {headerStats.servedToday}
                </span>
                <span className="text-[11px] leading-[14px] text-[var(--color-text-muted)] whitespace-nowrap">served today</span>
              </div>
              <div className="flex flex-col items-center leading-none gap-[6px] flex-1">
                <span
                  className={cn(
                    'text-[16px] leading-[22px] font-semibold tabular-nums',
                    headerStats.rightNowLate > 0 ? 'text-[var(--color-negative-fg)]' : 'text-[var(--color-text-primary)]',
                  )}
                >
                  {headerStats.rightNowLate} late
                </span>
                <span className="text-[11px] leading-[14px] text-[var(--color-text-muted)] whitespace-nowrap">right now</span>
              </div>
            </div>
          )}
        </div>
      </header>

      <main className="flex-1 min-h-0 flex flex-col overflow-hidden">{children}</main>
    </div>
  )
}
