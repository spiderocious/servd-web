import { useState } from 'react'
import { Repeat, Show } from 'meemaw'
import { Plus, MoreHorizontal, Eye, EyeOff } from '@icons'
import { OwnerShell } from '../layout/owner-shell'
import menuMock from '../mocks/menu.json'
import { ROUTES } from '@shared/constants/routes'
import { NavLink } from 'react-router-dom'

type Category = (typeof menuMock.categories)[0]

function CategoryRow({ cat, onToggle }: { cat: Category; onToggle: (id: string) => void }) {
  return (
    <div className="flex items-center gap-[16px] px-[32px] py-[16px] border-b border-[var(--color-border-subtle)] hover:bg-[var(--color-page-bg)] transition-colors group">
      <div className="flex-1 min-w-0">
        <p className="text-[15px] font-medium text-[var(--color-text-primary)] leading-5">{cat.name}</p>
        <p className="text-[13px] text-[var(--color-text-muted)] leading-[18px] mt-[2px]">
          {cat.dishes} item{cat.dishes !== 1 ? 's' : ''}
        </p>
      </div>
      <div className="flex items-center gap-[8px] opacity-0 group-hover:opacity-100 transition-opacity">
        <button
          type="button"
          onClick={() => onToggle(cat.id)}
          className="flex items-center gap-[6px] px-[12px] py-[6px] rounded-[8px] border border-[var(--color-border-subtle)] text-[13px] text-[var(--color-text-muted)] hover:bg-[var(--color-panel-bg)] transition-colors"
        >
          <Show when={cat.showOnMenu}><Eye size={14} /></Show>
          <Show when={!cat.showOnMenu}><EyeOff size={14} /></Show>
          {cat.showOnMenu ? 'Visible' : 'Hidden'}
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
          cat.showOnMenu
            ? 'bg-[#ddf3e4] text-[#1a7a44]'
            : 'bg-[#f4f4f2] text-[var(--color-text-muted)]'
        }`}
      >
        {cat.showOnMenu ? 'Visible' : 'Hidden'}
      </span>
    </div>
  )
}

const MENU_TABS = [
  { id: 'items', label: 'Items', path: ROUTES.OWNER.MENU.absPath },
  { id: 'categories', label: 'Categories', path: ROUTES.OWNER.MENU_CATEGORIES.absPath },
  { id: 'add-ons', label: 'Add-ons', path: ROUTES.OWNER.MENU_ADDONS.absPath },
]

export function OwnerMenuCategoriesScreen() {
  const [categories, setCategories] = useState(menuMock.categories)

  function toggleCategory(id: string) {
    setCategories((prev) =>
      prev.map((c) => (c.id === id ? { ...c, showOnMenu: !c.showOnMenu } : c)),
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
            {categories.length} categories
          </p>
          <button
            type="button"
            className="flex items-center gap-[8px] px-[16px] py-[9px] rounded-pill bg-[var(--color-brand-primary)] text-[14px] font-medium text-white hover:opacity-90 transition-opacity"
          >
            <Plus size={16} />
            Add category
          </button>
        </div>

        {/* Categories list */}
        <div className="flex-1 overflow-y-auto">
          <Repeat each={categories}>
            {(cat) => (
              <CategoryRow key={cat.id} cat={cat} onToggle={toggleCategory} />
            )}
          </Repeat>
        </div>
      </div>
    </OwnerShell>
  )
}
