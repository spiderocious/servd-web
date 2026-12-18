import { useState } from 'react'
import { Repeat } from 'meemaw'
import { Plus, MoreHorizontal } from '@icons'
import { NavLink } from 'react-router-dom'
import { OwnerShell } from '../layout/owner-shell'
import { ROUTES } from '@shared/constants/routes'
import menuMock from '../mocks/menu.json'

type Addon = (typeof menuMock.addons)[0]

const MENU_TABS = [
  { id: 'items', label: 'Items', path: ROUTES.OWNER.MENU.absPath },
  { id: 'categories', label: 'Categories', path: ROUTES.OWNER.MENU_CATEGORIES.absPath },
  { id: 'add-ons', label: 'Add-ons', path: ROUTES.OWNER.MENU_ADDONS.absPath },
]

function AddonRow({ addon, onToggle }: { addon: Addon; onToggle: (id: string) => void }) {
  return (
    <div className="flex items-center gap-[16px] px-[32px] py-[16px] border-b border-[var(--color-border-subtle)] hover:bg-[var(--color-page-bg)] transition-colors group">
      <div className="flex-1 min-w-0">
        <p className="text-[15px] font-medium text-[var(--color-text-primary)] leading-5">{addon.name}</p>
        <p className="text-[13px] text-[var(--color-text-muted)] leading-[18px] mt-[2px]">{addon.price}</p>
      </div>
      <div className="flex items-center gap-[8px] opacity-0 group-hover:opacity-100 transition-opacity">
        <button
          type="button"
          onClick={() => onToggle(addon.id)}
          className="px-[12px] py-[6px] rounded-[8px] border border-[var(--color-border-subtle)] text-[13px] text-[var(--color-text-muted)] hover:bg-[var(--color-panel-bg)] transition-colors"
        >
          {addon.status === 'available' ? 'Disable' : 'Enable'}
        </button>
        <button
          type="button"
          className="w-[32px] h-[32px] flex items-center justify-center rounded-[8px] text-[var(--color-text-muted)] hover:bg-[var(--color-panel-bg)] transition-colors"
        >
          <MoreHorizontal size={16} />
        </button>
      </div>
      <span
        className={`shrink-0 px-[10px] py-[4px] rounded-pill text-[12px] font-medium ${
          addon.status === 'available'
            ? 'bg-[#ddf3e4] text-[#1a7a44]'
            : 'bg-[#f4f4f2] text-[var(--color-text-muted)]'
        }`}
      >
        {addon.status === 'available' ? 'Active' : 'Disabled'}
      </span>
    </div>
  )
}

export function OwnerMenuAddonsScreen() {
  const [addons, setAddons] = useState(menuMock.addons)

  function toggleAddon(id: string) {
    setAddons((prev) =>
      prev.map((a) =>
        a.id === id ? { ...a, status: a.status === 'available' ? 'sold_out' : 'available' } : a,
      ),
    )
  }

  return (
    <OwnerShell pageTitle="Menus">
      <div className="flex flex-col h-full">
        {/* Tab bar */}
        <div className="flex gap-0 px-[32px] border-b border-[var(--color-border-subtle)] shrink-0">
          {MENU_TABS.map((tab) => (
            <NavLink key={tab.id} to={tab.path}>
              {({ isActive }) => (
                <span
                  className={`flex items-center px-[16px] py-[16px] text-[14px] font-medium border-b-2 transition-colors block ${
                    isActive
                      ? 'border-[var(--color-brand-primary)] text-[var(--color-brand-primary)]'
                      : 'border-transparent text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)]'
                  }`}
                >
                  {tab.label}
                </span>
              )}
            </NavLink>
          ))}
        </div>

        {/* Toolbar */}
        <div className="flex items-center gap-[12px] px-[32px] py-[20px] shrink-0">
          <p className="flex-1 text-[14px] text-[var(--color-text-muted)]">
            {addons.length} add-ons
          </p>
          <button
            type="button"
            className="flex items-center gap-[8px] px-[16px] py-[9px] rounded-pill bg-[var(--color-brand-primary)] text-[14px] font-medium text-white hover:opacity-90 transition-opacity"
          >
            <Plus size={16} />
            Add add-on
          </button>
        </div>

        {/* Add-ons list */}
        <div className="flex-1 overflow-y-auto">
          <Repeat each={addons}>
            {(addon) => (
              <AddonRow key={addon.id} addon={addon} onToggle={toggleAddon} />
            )}
          </Repeat>
        </div>
      </div>
    </OwnerShell>
  )
}
