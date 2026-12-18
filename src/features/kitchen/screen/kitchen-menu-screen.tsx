import { useMemo, useState } from 'react'
import { Repeat, Show } from 'meemaw'
import { Search, AlertTriangle } from '@icons'
import { Input } from '@ui/primitives/input'
import { Switch } from '@ui/primitives/switch'
import { cn } from '@shared/utils/cn'
import { KitchenShell } from '../layout/kitchen-shell'
import { TakeoffModal } from '../components/takeoff-modal'
import { SizeToggleDrawer } from '../components/size-toggle-drawer'
import menuMock from '../mocks/kitchen-menu.json'
import boardMock from '../mocks/kitchen-orders-board.json'

type DishStatus = 'available' | 'sold_out' | 'unavailable'

interface Dish {
  id: string
  name: string
  meta: string
  status: DishStatus
  available: boolean
  untilNote?: string
  variationNote?: string
  sizes?: { id: string; label: string; price: string; available: boolean; note?: string }[]
  addOns?: { id: string; label: string; price: string; available: boolean; note?: string }[]
}

type FilterChip = 'all' | 'available' | 'off'

function DishRow({
  dish,
  onToggleAvailable,
  onOpenOptions,
}: Readonly<{
  dish: Dish
  onToggleAvailable: (next: boolean) => void
  onOpenOptions: () => void
}>) {
  const hasOptions = !!(dish.sizes?.length || dish.addOns?.length)

  return (
    <div className="flex items-start gap-4 px-4 py-[13px] border-t border-[var(--color-border-subtle)] first:border-t-0">
      <div className="w-12 h-12 rounded-[10px] bg-[var(--color-page-bg)] shrink-0" aria-hidden="true" />

      <div className="flex-1 min-w-0 flex flex-col gap-[2px]">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-[15px] leading-[22px] font-medium text-[var(--color-text-primary)]">
            {dish.name}
          </span>
          {dish.status !== 'available' && (
            <span className="inline-flex items-center gap-1.5 text-[12px] leading-4 font-medium text-[var(--color-text-muted)]">
              <span
                className={cn(
                  'w-1.5 h-1.5 rounded-full',
                  dish.status === 'sold_out' ? 'bg-[var(--color-negative-solid)]' : 'bg-[var(--color-text-disabled)]',
                )}
              />
              {dish.status === 'sold_out' ? 'Sold out' : 'Unavailable'}
            </span>
          )}
        </div>
        <span className="text-[13px] leading-[18px] text-[var(--color-text-muted)]">{dish.meta}</span>
        {(dish.untilNote || dish.variationNote) && (
          <div className="flex items-center gap-1.5 mt-1">
            <AlertTriangle size={14} className="shrink-0 text-[var(--color-text-muted)]" aria-hidden="true" />
            <span className="text-[13px] leading-[18px] text-[var(--color-text-muted)]">
              {dish.untilNote ?? dish.variationNote}
            </span>
          </div>
        )}
      </div>

      {hasOptions ? (
        <button
          type="button"
          onClick={onOpenOptions}
          className="shrink-0 h-9 px-3 rounded-[8px] border border-[var(--color-border-subtle)] text-[13px] leading-[18px] font-medium text-[var(--color-text-primary)] hover:bg-[var(--color-page-bg)] transition-colors"
        >
          Sizes &amp; options
        </button>
      ) : (
        <button
          type="button"
          onClick={onOpenOptions}
          className="shrink-0 h-9 px-3 rounded-[8px] border border-[var(--color-border-subtle)] text-[13px] leading-[18px] font-medium text-[var(--color-text-primary)] hover:bg-[var(--color-page-bg)] transition-colors"
        >
          Details
        </button>
      )}

      <Switch
        checked={dish.available}
        onCheckedChange={onToggleAvailable}
        aria-label={`Toggle ${dish.name} availability`}
        className="mt-2 shrink-0"
      />
    </div>
  )
}

export function KitchenMenuScreen() {
  const [activeCategory, setActiveCategory] = useState('all')
  const [filter, setFilter] = useState<FilterChip>('all')
  const [query, setQuery] = useState('')
  const [groups, setGroups] = useState(menuMock.groups as { id: string; label: string; dishes: Dish[] }[])
  const [takeoffDish, setTakeoffDish] = useState<Dish | null>(null)
  const [optionsDish, setOptionsDish] = useState<Dish | null>(null)

  const offCount = useMemo(
    () => groups.flatMap((g) => g.dishes).filter((d) => !d.available).length,
    [groups],
  )

  function setDishAvailability(dishId: string, available: boolean) {
    setGroups((prev) =>
      prev.map((g) => ({
        ...g,
        dishes: g.dishes.map((d) =>
          d.id === dishId ? { ...d, available, status: available ? 'available' : d.status } : d,
        ),
      })),
    )
  }

  function handleToggle(dish: Dish, next: boolean) {
    if (!next) {
      setTakeoffDish(dish)
      return
    }
    setDishAvailability(dish.id, true)
  }

  function confirmTakeoff(status: DishStatus, note?: string) {
    if (!takeoffDish) return
    setGroups((prev) =>
      prev.map((g) => ({
        ...g,
        dishes: g.dishes.map((d) =>
          d.id === takeoffDish.id ? { ...d, available: false, status, untilNote: note } : d,
        ),
      })),
    )
    setTakeoffDish(null)
  }

  const visibleGroups = groups
    .filter((g) => activeCategory === 'all' || g.id === activeCategory)
    .map((g) => ({
      ...g,
      dishes: g.dishes.filter((d) => {
        if (filter === 'available' && !d.available) return false
        if (filter === 'off' && d.available) return false
        if (query && !d.name.toLowerCase().includes(query.toLowerCase())) return false
        return true
      }),
    }))
    .filter((g) => g.dishes.length > 0)

  return (
    <KitchenShell
      active="menu"
      restaurantName={boardMock.restaurant.name}
      branchName={boardMock.restaurant.branch}
      headerStats={boardMock.headerStats}
    >
      <div className="flex-1 min-h-0 flex overflow-hidden">
        {/* Categories sidebar */}
        <aside className="hidden md:flex w-[240px] shrink-0 flex-col gap-1 p-5 border-r border-[var(--color-border-subtle)] overflow-y-auto">
          <span className="text-[12px] leading-4 font-medium text-[var(--color-text-muted)] px-3 pb-2">Categories</span>
          <Repeat each={menuMock.categories}>
            {(cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setActiveCategory(cat.id)}
                className={cn(
                  'flex items-center justify-between h-[42px] px-3 rounded-[8px] text-[14px] leading-5 transition-colors',
                  activeCategory === cat.id
                    ? 'bg-[var(--color-brand-primary-muted)] text-[var(--color-brand-primary)] font-medium'
                    : 'text-[var(--color-text-primary)] hover:bg-[var(--color-page-bg)]',
                )}
              >
                <span>{cat.label}</span>
                <span className="text-[13px] tabular-nums text-[var(--color-text-muted)]">{cat.count}</span>
              </button>
            )}
          </Repeat>

          <div className="flex-1" />

          <Show when={offCount > 0}>
            <div className="rounded-[10px] bg-[var(--color-page-bg)] p-3 flex flex-col gap-1">
              <span className="text-[14px] leading-5 font-medium text-[var(--color-text-primary)]">
                {offCount} off the menu now
              </span>
              <span className="text-[12px] leading-4 text-[var(--color-text-muted)]">
                {menuMock.offMenuNow.note}
              </span>
            </div>
          </Show>
        </aside>

        {/* Dishes list */}
        <div className="flex-1 min-w-0 flex flex-col overflow-hidden">
          <div className="flex items-center gap-2 p-4 border-b border-[var(--color-border-subtle)] shrink-0 flex-wrap">
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search dishes and add-ons"
              leftElement={<Search size={16} />}
              className="flex-1 min-w-[200px]"
            />
            <div className="flex items-center gap-1.5">
              {(['all', 'available', 'off'] as FilterChip[]).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setFilter(f)}
                  className={cn(
                    'h-9 px-3 rounded-pill text-[13px] leading-[18px] font-medium transition-colors whitespace-nowrap',
                    filter === f
                      ? 'bg-[var(--color-text-primary)] text-white'
                      : 'bg-[var(--color-page-bg)] text-[var(--color-text-primary)] hover:bg-[var(--color-border-subtle)]',
                  )}
                >
                  {f === 'all' ? 'All' : f === 'available' ? 'Available' : `Off the menu · ${offCount}`}
                </button>
              ))}
            </div>
          </div>

          {/* Category chips — mobile only */}
          <div className="md:hidden flex items-center gap-1.5 px-4 py-3 border-b border-[var(--color-border-subtle)] overflow-x-auto shrink-0">
            <Repeat each={menuMock.categories}>
              {(cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setActiveCategory(cat.id)}
                  className={cn(
                    'h-8 px-3 rounded-pill text-[13px] leading-[18px] font-medium transition-colors whitespace-nowrap shrink-0',
                    activeCategory === cat.id
                      ? 'bg-[var(--color-text-primary)] text-white'
                      : 'bg-[var(--color-page-bg)] text-[var(--color-text-primary)] hover:bg-[var(--color-border-subtle)]',
                  )}
                >
                  {cat.label}
                </button>
              )}
            </Repeat>
          </div>

          <div className="flex-1 overflow-y-auto">
            <Show
              when={visibleGroups.length > 0}
              fallback={
                <div className="flex flex-col items-center justify-center h-full gap-1 text-center px-6">
                  <span className="text-[15px] font-medium text-[var(--color-text-primary)]">No dishes found</span>
                  <span className="text-[13px] text-[var(--color-text-muted)]">Try a different search or filter.</span>
                </div>
              }
            >
              <Repeat each={visibleGroups}>
                {(group) => (
                  <div key={group.id} className="border-b border-[var(--color-border-subtle)]">
                    <div className="flex items-center justify-between px-4 h-10 bg-[var(--color-page-bg)]">
                      <span className="text-[13px] leading-5 font-semibold text-[var(--color-text-primary)]">
                        {group.label}
                      </span>
                      <span className="text-[12px] leading-4 text-[var(--color-text-muted)]">Available</span>
                    </div>
                    <Repeat each={group.dishes}>
                      {(dish) => (
                        <DishRow
                          key={dish.id}
                          dish={dish}
                          onToggleAvailable={(next) => handleToggle(dish, next)}
                          onOpenOptions={() => setOptionsDish(dish)}
                        />
                      )}
                    </Repeat>
                  </div>
                )}
              </Repeat>
            </Show>
          </div>
        </div>
      </div>

      <TakeoffModal
        dish={takeoffDish}
        onClose={() => setTakeoffDish(null)}
        onConfirm={confirmTakeoff}
      />

      <SizeToggleDrawer
        dish={optionsDish}
        onClose={() => setOptionsDish(null)}
      />
    </KitchenShell>
  )
}
