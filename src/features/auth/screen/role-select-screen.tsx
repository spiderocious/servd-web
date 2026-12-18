import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Repeat } from 'meemaw'
import { ChefHat, ShieldUser, UserSettings, Wallet, Bell } from '@icons'
import { cn } from '@shared/utils/cn'
import { ROUTES } from '@shared/constants/routes'
import roleMock from '../mocks/role-select.json'

const ICONS = { ShieldUser, UserSettings, Wallet, ChefHat, Bell } as const

const DESTINATION: Record<string, string> = {
  owner: ROUTES.OWNER.DASHBOARD.absPath,
  manager: ROUTES.OWNER.DASHBOARD.absPath,
  cashier: ROUTES.OWNER.ORDERS.absPath,
  kitchen: ROUTES.KITCHEN.DISPLAY.absPath,
  waiter: ROUTES.WAITER.ORDERS.absPath,
}

const BADGE_STYLES: Record<string, string> = {
  blue: 'bg-[var(--color-brand-primary-muted)] text-[var(--color-brand-primary)]',
  violet: 'bg-[var(--color-info-bg)] text-[var(--color-info-fg)]',
  amber: 'bg-[var(--color-warning-bg)] text-[var(--color-warning-fg)]',
  orange: 'bg-[var(--color-negative-bg)] text-[var(--color-negative-fg)]',
  green: 'bg-[var(--color-positive-bg)] text-[var(--color-positive-fg)]',
}

const RING_STYLES: Record<string, string> = {
  blue: 'group-hover:border-[var(--color-brand-primary)]',
  violet: 'group-hover:border-[var(--color-info-fg)]',
  amber: 'group-hover:border-[var(--color-warning-fg)]',
  orange: 'group-hover:border-[var(--color-negative-fg)]',
  green: 'group-hover:border-[var(--color-positive-fg)]',
}

export function RoleSelectScreen() {
  const navigate = useNavigate()
  const [selectedId, setSelectedId] = useState<string | null>(null)

  function handleSelect(roleId: string) {
    setSelectedId(roleId)
    setTimeout(() => {
      navigate(DESTINATION[roleId] ?? ROUTES.OWNER.DASHBOARD.absPath)
    }, 500)
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-[var(--color-page-bg)] px-[16px] py-[48px]">
      <div className="flex flex-col items-center gap-[40px] w-full max-w-[920px]">
        <div className="flex flex-col items-center gap-[8px] text-center">
          <h1 className="text-[26px] md:text-[32px] leading-[32px] md:leading-[40px] font-medium text-[var(--color-text-primary)] tracking-[-0.6px]">
            Who&apos;s working?
          </h1>
          <p className="text-[14px] leading-5 text-[var(--color-text-muted)]">
            Choose a role to continue into the workspace built for it.
          </p>
        </div>

        <div className="flex flex-wrap items-stretch justify-center gap-[20px] md:gap-[24px]">
          <Repeat each={roleMock.roles}>
            {(role) => {
              const Icon = ICONS[role.icon as keyof typeof ICONS]
              const active = selectedId === role.id
              const fading = selectedId !== null && !active
              return (
                <button
                  key={role.id}
                  type="button"
                  onClick={() => handleSelect(role.id)}
                  disabled={selectedId !== null}
                  className={cn(
                    'group flex flex-col items-center gap-[14px] w-[140px] md:w-[160px] transition-opacity',
                    fading && 'opacity-30',
                  )}
                >
                  <span
                    className={cn(
                      'flex items-center justify-center w-[100px] h-[100px] md:w-[120px] md:h-[120px] rounded-[20px] border-2 border-transparent transition-all',
                      BADGE_STYLES[role.color],
                      RING_STYLES[role.color],
                      active && 'scale-95',
                    )}
                  >
                    <Icon size={44} />
                  </span>
                  <span className="flex flex-col items-center gap-[2px]">
                    <span className="text-[15px] leading-5 font-medium text-[var(--color-text-primary)]">
                      {role.label}
                    </span>
                    <span className="text-[12px] leading-4 text-[var(--color-text-muted)] text-center">
                      {role.description}
                    </span>
                  </span>
                </button>
              )
            }}
          </Repeat>
        </div>

        {selectedId && (
          <p className="text-[13px] leading-[18px] text-[var(--color-text-muted)]">
            Entering as {roleMock.roles.find((r) => r.id === selectedId)?.label}…
          </p>
        )}
      </div>
    </div>
  )
}
