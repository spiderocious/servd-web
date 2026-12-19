import { useCallback, useEffect, useMemo, useState } from 'react'
import { Repeat, Show } from 'meemaw'
import { Search, AlertTriangle } from '@icons'
import { Input } from '@ui/primitives/input'
import { Switch } from '@ui/primitives/switch'
import { cn } from '@shared/utils/cn'
import { KitchenShell } from '../layout/kitchen-shell'
import { TakeoffModal } from '../components/takeoff-modal'
import { SizeToggleDrawer } from '../components/size-toggle-drawer'
import { useAuth } from '@shared/context/auth-context'
import { useToast } from '@shared/context/toast-context'
import { apiClient } from '@shared/services/api-client'
import { EP } from '@shared/constants/endpoints'
import { ApiError } from '@shared/types/api-error'
import { resolveError } from '@shared/api/codes'
import type { BusinessView, BranchView } from '@features/owner/types/settings'
import boardMock from '../mocks/kitchen-orders-board.json'

type DishStatus = 'available' | 'sold_out' | 'unavailable'

interface KitchenOptionView {
  id: string
  label: string
  state: DishStatus
  until: string | null
}

interface KitchenItemView {
  itemId: string
  name: string
  groupId: string
  groupName: string
  state: DishStatus
  until: string | null
  variations: KitchenOptionView[]
  sides: KitchenOptionView[]
}

/** The row shape `DishRow`/`TakeoffModal`/`SizeToggleDrawer` render — a thin view over
 * `KitchenItemView`, since those components were built against the old mock `Dish` shape (which
 * had price/meta fields the real API doesn't return). */
interface Dish {
  id: string
  name: string
  groupName: string
  status: DishStatus
  available: boolean
  untilNote?: string
  sizes?: { id: string; label: string; available: boolean }[]
  addOns?: { id: string; label: string; available: boolean }[]
}

function untilNoteFor(state: DishStatus, until: string | null): string | undefined {
  if (state === 'available') return undefined
  const label = state === 'sold_out' ? 'Sold out' : 'Unavailable'
  if (!until) return undefined
  const d = new Date(until)
  return `${label} until ${d.toLocaleString(undefined, { hour: 'numeric', minute: '2-digit', hour12: true })}`
}

function toDish(item: KitchenItemView): Dish {
  return {
    id: item.itemId,
    name: item.name,
    groupName: item.groupName,
    status: item.state,
    available: item.state === 'available',
    untilNote: untilNoteFor(item.state, item.until),
    sizes: item.variations.map((v) => ({ id: v.id, label: v.label, available: v.state === 'available' })),
    addOns: item.sides.map((s) => ({ id: s.id, label: s.label, available: s.state === 'available' })),
  }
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
        <span className="text-[13px] leading-[18px] text-[var(--color-text-muted)]">{dish.groupName}</span>
        {dish.untilNote && (
          <div className="flex items-center gap-1.5 mt-1">
            <AlertTriangle size={14} className="shrink-0 text-[var(--color-text-muted)]" aria-hidden="true" />
            <span className="text-[13px] leading-[18px] text-[var(--color-text-muted)]">{dish.untilNote}</span>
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

/**
 * @figma-screen Kitchen · Menu
 * @figma-node   2231:1043
 * @figma-url    https://www.figma.com/design/dsroCp3uKgv0ksHAbiB2en/Servd?node-id=2231-1043
 * @figma-mobile 2233:1726
 * @figma-verified 2026-12-18
 * @route /kitchen/menu
 * @figma-note Dish availability list with category rail + Sizes & options + sold-out/off-menu
 *   filters. Sub-states (each its own frame): take-off-menu sheet 2233:1047 / mobile 2233:1898;
 *   sizes & options 2233:1273 / mobile 2254:1931; marked sold out 2233:1516 / mobile 2254:2175.
 *   Kitchen app still on mock (NOTE-25).
 */
export function KitchenMenuScreen() {
  const { user } = useAuth()
  const { toast } = useToast()
  const branchId = user?.homeBranchId ?? null
  const [business, setBusiness] = useState<BusinessView | null>(null)
  const [branch, setBranch] = useState<BranchView | null>(null)
  const [activeCategory, setActiveCategory] = useState('all')
  const [filter, setFilter] = useState<FilterChip>('all')
  const [query, setQuery] = useState('')
  const [items, setItems] = useState<KitchenItemView[]>([])
  const [takeoffDish, setTakeoffDish] = useState<Dish | null>(null)
  const [optionsDish, setOptionsDish] = useState<Dish | null>(null)

  const loadItems = useCallback(async () => {
    try {
      const rows = await apiClient.get<KitchenItemView[]>(EP.KITCHEN_ITEMS)
      setItems(rows ?? [])
    } catch (err) {
      toast(err instanceof ApiError ? resolveError(err).message : 'Could not load the menu.', 'error')
    }
  }, [toast])

  useEffect(() => {
    loadItems()
  }, [loadItems])

  useEffect(() => {
    Promise.all([
      apiClient.get<BusinessView>(EP.OWNER_BUSINESS_PROFILE),
      apiClient.get<BranchView[]>(EP.OWNER_BUSINESS_BRANCHES),
    ])
      .then(([biz, branches]) => {
        setBusiness(biz)
        setBranch(branches.find((b) => b.id === branchId) ?? null)
      })
      .catch(() => {})
  }, [branchId])

  const dishes = useMemo(() => items.map(toDish), [items])
  const offCount = useMemo(() => dishes.filter((d) => !d.available).length, [dishes])

  const categories = useMemo(() => {
    const byGroup = new Map<string, { id: string; label: string; count: number }>()
    for (const it of items) {
      const g = byGroup.get(it.groupId) ?? { id: it.groupId, label: it.groupName, count: 0 }
      g.count += 1
      byGroup.set(it.groupId, g)
    }
    return [{ id: 'all', label: 'All dishes', count: items.length }, ...byGroup.values()]
  }, [items])

  async function setAvailability(targetKind: 'item' | 'variation' | 'side', targetId: string, state: DishStatus, until: string | null) {
    try {
      await apiClient.post(EP.KITCHEN_AVAILABILITY, {
        targetKind,
        targetId,
        state,
        until,
        branchId,
      })
      await loadItems()
    } catch (err) {
      toast(err instanceof ApiError ? resolveError(err).message : 'Could not update availability.', 'error')
    }
  }

  function handleToggle(dish: Dish, next: boolean) {
    if (!next) {
      setTakeoffDish(dish)
      return
    }
    setAvailability('item', dish.id, 'available', null)
  }

  function confirmTakeoff(status: DishStatus, until: string | null) {
    if (!takeoffDish) return
    setAvailability('item', takeoffDish.id, status, until)
    setTakeoffDish(null)
  }

  const visibleGroups = categories
    .filter((c) => c.id !== 'all')
    .map((g) => ({ ...g, dishes: dishes.filter((d) => items.find((it) => it.itemId === d.id)?.groupId === g.id) }))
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
      restaurantName={business?.name ?? ''}
      branchName={branch?.name ?? ''}
      headerStats={boardMock.headerStats}
    >
      <div className="flex-1 min-h-0 flex overflow-hidden">
        {/* Categories sidebar */}
        <aside className="hidden md:flex w-[240px] shrink-0 flex-col gap-1 p-5 border-r border-[var(--color-border-subtle)] overflow-y-auto">
          <span className="text-[12px] leading-4 font-medium text-[var(--color-text-muted)] px-3 pb-2">Categories</span>
          <Repeat each={categories}>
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
                Guests and waiters stop seeing these until they&rsquo;re turned back on.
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
            <Repeat each={categories}>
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
                      <span className="text-[12px] leading-4 text-[var(--color-text-muted)]">
                        {group.dishes.filter((d) => d.available).length}/{group.dishes.length} available
                      </span>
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
        onToggleWhole={(next) => {
          if (optionsDish) setAvailability('item', optionsDish.id, next ? 'available' : 'sold_out', null)
        }}
        onToggleSize={(sizeId, next) => setAvailability('variation', sizeId, next ? 'available' : 'sold_out', null)}
        onToggleAddOn={(addOnId, next) => setAvailability('side', addOnId, next ? 'available' : 'sold_out', null)}
      />
    </KitchenShell>
  )
}
