import { cn } from '@shared/utils/cn'
import {
  bellUrl,
  cartBrandUrl,
  cartUrl,
  chevronUrl,
  circleClockUrl,
  clockUrl,
  foodPlaceholderUrl,
  forkKnifeUrl,
  locationPinUrl,
  restaurantLogoSmUrl,
  restaurantLogoUrl,
  searchBrandUrl,
  searchUrl,
  starMedalOnBrandUrl,
  starMedalUrl,
  sunMoonBrandUrl,
  sunMoonUrl,
  timeLineUrl,
  wineUrl,
  bellFabUrl,
  eyeUrl,
  pencilUrl,
} from '@ui/assets/menu'
import { Repeat, Show } from 'meemaw'
import { displayPrice, formatAmount, formatNaira, formatWhole, variationsFor, type MenuItem } from './use-cart'
import type { ReactNode, Ref } from 'react'

/* ── Shared tokens ───────────────────────────────────────────────── */

export const DISPLAY = 'font-[family-name:var(--font-display)] font-normal'
const LOGO_SHADOW =
  'shadow-[0px_2px_4px_-1px_rgba(5,5,5,0.04),0px_6px_20px_-6px_rgba(20,20,20,0.11),0px_0px_0px_1px_rgba(5,5,5,0.04)]'
const CASE = { fontFeatureSettings: '"case" 1' } as const
const NUMS = { fontFeatureSettings: '"salt" 1, "ordn" 1, "dlig" 1, "lnum" 1, "tnum" 1' } as const

export type Restaurant = {
  name: string
  /** Neither is in the real guest menu payload (GuestBusiness is just {id, name}) — omitted when
   * there's no real data, never fabricated. See notice.md. */
  location?: string
  openUntil?: string
  /** The real guest payload carries no table/branch identity at all, so this is a generic label. */
  table: string
}

export type Category = {
  id: string
  label: string
  mobileLabel?: string
  icon?: string
  desktopOnly?: boolean
}


const CHIP_ICON: Record<string, { on: string; off: string }> = {
  star: { on: starMedalOnBrandUrl, off: starMedalUrl },
  fork: { on: forkKnifeUrl, off: forkKnifeUrl },
  wine: { on: wineUrl, off: wineUrl },
}

/* ── Storefront logo ─────────────────────────────────────────────── */

function StorefrontLogo({ size }: Readonly<{ size: 'lg' | 'sm' }>) {
  const lg = size === 'lg'
  return (
    <div
      className={cn(
        'relative shrink-0 overflow-clip rounded-full border-[1.5px] border-[var(--color-border-subtle)] bg-[var(--color-panel-bg)]',
        LOGO_SHADOW,
        lg ? 'size-14' : 'size-[41px]',
      )}
    >
      <img
        alt=""
        src={lg ? restaurantLogoUrl : restaurantLogoSmUrl}
        width={lg ? 47 : 27.513}
        height={lg ? 38.759 : 22.689}
        className={cn(
          'absolute left-1/2 max-w-none -translate-x-1/2 -translate-y-1/2',
          lg ? 'top-[calc(50%-4.38px)]' : 'top-[calc(50%-3.12px)]',
        )}
      />
    </div>
  )
}

/* ── Desktop header ──────────────────────────────────────────────── */

type HeaderProps = {
  restaurant: Restaurant
  appearanceOpen: boolean
  onAppearance: () => void
  onCallWaiter: () => void
  onCart: () => void
  cartCount: number
  appearanceSlot?: ReactNode
  themeButtonRef?: Ref<HTMLButtonElement>
}

export function DesktopHeader({
  restaurant,
  appearanceOpen,
  onAppearance,
  onCallWaiter,
  onCart,
  cartCount,
  appearanceSlot,
  themeButtonRef,
}: Readonly<HeaderProps>) {
  return (
    <header className="border-b-[0.5px] border-[var(--color-border-subtle)] bg-[var(--color-panel-bg)]">
      <div className="mx-auto flex max-w-[1200px] items-end gap-6 px-6 pb-[30px] pt-[22px] xl:px-0">
        <div className="flex min-w-0 flex-1 items-end gap-4">
          <StorefrontLogo size="lg" />
          <div className="flex min-w-0 flex-col gap-1">
            <h1
              className={cn(DISPLAY, 'truncate text-[24px] leading-8 tracking-[-0.48px] text-[var(--color-text-primary)]')}
            >
              {restaurant.name}
            </h1>
            <Show when={!!restaurant.location || !!restaurant.openUntil}>
              <div className="flex items-center gap-2 whitespace-nowrap text-[14px] leading-4 text-[var(--color-text-muted)]">
                <Show when={!!restaurant.location}>
                  <span className="flex items-center gap-1">
                    <img alt="" src={locationPinUrl} width={12} height={12} />
                    {restaurant.location}
                  </span>
                </Show>
                <Show when={!!restaurant.location && !!restaurant.openUntil}>
                  <span aria-hidden="true">·</span>
                </Show>
                <Show when={!!restaurant.openUntil}>
                  <span className="flex items-center gap-1">
                    <img alt="" src={circleClockUrl} width={12} height={12} />
                    <span className="underline decoration-solid underline-offset-2">{restaurant.openUntil}</span>
                  </span>
                </Show>
              </div>
            </Show>
          </div>
        </div>

        <div className="flex h-14 min-w-0 flex-1 items-end gap-2 lg:max-w-[600px]">
          <label className="flex h-10 min-w-0 flex-1 cursor-text items-center justify-between gap-2 rounded-[32px] bg-[var(--color-page-bg)] px-4">
            <input
              type="search"
              placeholder="Search products"
              className="min-w-0 flex-1 bg-transparent text-[14px] font-medium leading-5 text-[var(--color-text-primary)] outline-none placeholder:text-[var(--color-text-muted)]"
            />
            <img alt="" src={searchUrl} width={16} height={16} />
          </label>

          <div className="relative shrink-0">
            <button
              ref={themeButtonRef}
              type="button"
              aria-label="Appearance"
              aria-expanded={appearanceOpen}
              onClick={onAppearance}
              className="flex size-10 items-center justify-center rounded-[20px] bg-[var(--menu-nav-active)] transition-colors hover:brightness-95"
            >
              <img alt="" src={sunMoonUrl} width={18} height={18} />
            </button>
            {appearanceSlot}
          </div>

          <button
            type="button"
            onClick={onCallWaiter}
            className="flex h-10 shrink-0 items-center gap-2 rounded-full border border-[var(--color-border-subtle)] pl-3.5 pr-4 text-[13px] font-medium leading-[18px] text-[var(--color-text-primary)] transition-colors hover:bg-[var(--color-page-bg)]"
          >
            <img alt="" src={bellUrl} width={16} height={16} />
            Call waiter
          </button>

          <span className="flex h-10 shrink-0 items-center rounded-full bg-[var(--color-page-bg)] px-4 text-[14px] font-medium leading-5 text-[var(--color-text-primary)]">
            {restaurant.table}
          </span>

          <button
            type="button"
            onClick={onCart}
            aria-label={`Cart, ${cartCount} items`}
            className="flex h-10 shrink-0 items-center gap-2 rounded-full bg-[var(--color-brand-primary)] px-4 text-[14px] font-medium leading-5 text-white transition-colors hover:bg-[var(--color-brand-primary-hover)]"
          >
            <img alt="" src={cartUrl} width={16} height={16} />
            <span key={cartCount} className="tabular-nums motion-safe:animate-[menu-pop-in_220ms_ease-out]">{cartCount}</span>
          </button>
        </div>
      </div>
    </header>
  )
}

/* ── Mobile header ───────────────────────────────────────────────── */

export function MobileHeader({
  onAppearance,
  onCart,
  cartCount,
}: Readonly<{ onAppearance: () => void; onCart: () => void; cartCount: number }>) {
  return (
    <header className="flex h-[54.921px] items-center justify-between border-b-[0.381px] border-[var(--color-border-subtle)] bg-[var(--color-panel-bg)] px-[12.205px]">
      <StorefrontLogo size="sm" />
      <div className="flex items-center gap-[12.205px]">
        <button
          type="button"
          aria-label="Appearance"
          onClick={onAppearance}
          className="flex size-[31px] items-center justify-center"
        >
          <img alt="" src={sunMoonBrandUrl} width={24} height={24} />
        </button>
        <button type="button" aria-label="Search" className="flex p-[6.102px]">
          <img alt="" src={searchBrandUrl} width={18.307} height={18.307} />
        </button>
        <button type="button" aria-label={`Cart, ${cartCount} items`} onClick={onCart} className="relative flex p-[6.102px]">
          <img alt="" src={cartBrandUrl} width={18.307} height={18.307} />
          <Show when={cartCount > 0}>
            <span
              key={cartCount}
              className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[var(--color-brand-primary)] px-1 text-[10px] font-semibold leading-none text-white motion-safe:animate-[menu-pop-in_220ms_ease-out]"
            >
              {cartCount}
            </span>
          </Show>
        </button>
      </div>
    </header>
  )
}

/* ── Category chips ──────────────────────────────────────────────── */

type ChipsProps = {
  categories: Category[]
  active: string
  onSelect: (id: string) => void
}

export function DesktopCategoryChips({ categories, active, onSelect }: Readonly<ChipsProps>) {
  return (
    <nav
      aria-label="Menu categories"
      className="border-b-[0.5px] border-[var(--color-border-subtle)] bg-[var(--color-panel-bg)]"
    >
      <div className="mx-auto flex max-w-[1200px] items-center gap-2 overflow-x-auto px-6 py-[22px] [scrollbar-width:none] xl:px-0">
        <Repeat each={categories}>
          {(cat) => {
            const on = cat.id === active
            const icon = cat.icon ? CHIP_ICON[cat.icon] : undefined
            return (
              <button
                key={cat.id}
                type="button"
                aria-pressed={on}
                onClick={() => onSelect(cat.id)}
                className={cn(
                  'flex h-10 shrink-0 items-center gap-2 rounded-[32px] px-4 text-[14px] font-medium leading-5 transition-colors',
                  on
                    ? 'bg-[var(--color-brand-primary)] text-white'
                    : 'bg-[var(--color-page-bg)] text-[var(--color-text-primary)] hover:bg-[var(--menu-nav-active)]',
                )}
              >
                <Show when={!!icon}>
                  <img alt="" src={on ? icon?.on : icon?.off} width={16} height={16} />
                </Show>
                {cat.label}
              </button>
            )
          }}
        </Repeat>
        <button
          type="button"
          className="flex h-10 shrink-0 items-center gap-2 rounded-[32px] bg-[var(--color-page-bg)] px-4 text-[14px] font-medium leading-5 text-[var(--color-text-primary)] transition-colors hover:bg-[var(--menu-nav-active)]"
        >
          More
          <img alt="" src={chevronUrl} width={16} height={16} className="-rotate-90" />
        </button>
      </div>
    </nav>
  )
}

export function MobileCategoryChips({ categories, active, onSelect }: Readonly<ChipsProps>) {
  return (
    <nav
      aria-label="Menu categories"
      className="flex items-end gap-[6.102px] overflow-x-auto border-b-[0.381px] border-[var(--color-border-subtle)] px-[12.205px] pb-[12.205px] pt-[9.153px] [scrollbar-width:none]"
    >
      <Repeat each={categories.filter((c) => !c.desktopOnly)}>
        {(cat) => {
          const on = cat.id === active
          return (
            <button
              key={cat.id}
              type="button"
              aria-pressed={on}
              onClick={() => onSelect(cat.id)}
              className={cn(
                'flex h-[24.409px] shrink-0 items-center justify-center rounded-full px-[9.153px] text-[10.679px] leading-[13.73px] tracking-[-0.0524px]',
                on
                  ? 'bg-[var(--color-brand-primary)] font-semibold text-white'
                  : 'bg-[var(--color-page-bg)] font-medium text-[var(--color-text-primary)]',
              )}
            >
              {cat.mobileLabel ?? cat.label}
            </button>
          )
        }}
      </Repeat>
    </nav>
  )
}

/* ── Section heading ─────────────────────────────────────────────── */

export function PopularHeading({ tone }: Readonly<{ tone: 'muted' | 'primary' }>) {
  return (
    <h2
      className={cn(
        DISPLAY,
        'flex items-center gap-[4.994px] text-[19.978px] leading-[25px] tracking-[-0.4076px]',
        tone === 'muted' ? 'text-[var(--color-text-muted)]' : 'text-[var(--color-text-primary)]',
      )}
      style={CASE}
    >
      <img alt="" src={starMedalUrl} width={16} height={16} />
      Popular
    </h2>
  )
}

/* ── Popular cards ───────────────────────────────────────────────── */

function MetaDot() {
  return (
    <span aria-hidden="true" className={cn(DISPLAY, 'text-[16.981px] leading-[21px] tracking-[-0.4076px]')}>
      •
    </span>
  )
}

function ItemPhoto({ item, className }: Readonly<{ item: MenuItem; className?: string }>) {
  if (!item.photoUrl) {
    return (
      <div className={cn('absolute inset-0 flex items-center justify-center bg-[var(--color-page-bg)]', className)}>
        <img alt="" src={foodPlaceholderUrl} width={25} height={30} />
      </div>
    )
  }
  return <img alt={item.name} src={item.photoUrl} className={cn('absolute inset-0 size-full object-cover', className)} />
}

function SoldOutBadge() {
  return (
    <span className="absolute left-[6px] top-[6.69px] rounded-[32px] bg-[var(--color-page-bg)]/90 px-2 py-1 text-[10px] font-medium leading-[normal] text-[var(--color-text-muted)]">
      Out of stock
    </span>
  )
}

export function DesktopPopularCard({ item, onOpen }: Readonly<{ item: MenuItem; onOpen: () => void }>) {
  return (
    <button
      type="button"
      onClick={onOpen}
      aria-label={item.soldOut ? `${item.name} — out of stock` : `View ${item.name}`}
      className={cn(
        'group flex min-w-0 flex-col gap-[7.991px] text-left',
        item.soldOut ? 'cursor-default opacity-60' : 'cursor-pointer',
      )}
    >
      <div className="relative h-[234px] overflow-clip rounded-[15.982px] bg-[var(--color-panel-bg)]">
        <ItemPhoto item={item} className={cn('transition-transform duration-300', !item.soldOut && 'group-hover:scale-[1.03]')} />
        <Show when={item.soldOut}><SoldOutBadge /></Show>
      </div>
      <div className="flex flex-col gap-[3.996px] text-[var(--color-text-primary)]">
        <span className={cn(DISPLAY, 'block truncate text-[19.978px] leading-[25px] tracking-[-0.4076px]')} style={CASE}>
          {item.name}
        </span>
        <div className="flex items-center gap-[3.996px] tracking-[-0.4076px]">
          <span className="text-[13.985px] font-semibold leading-[18px]" style={CASE}>
            {formatNaira(displayPrice(item))}
          </span>
          <Show when={item.prepMinutes !== null}>
            <MetaDot />
            <span className="flex items-center gap-[3.996px] pr-[5.993px]">
              <img alt="" src={clockUrl} width={16} height={16} />
              <span className="text-[13.985px] font-semibold leading-[18px] text-[var(--color-text-muted)]" style={CASE}>
                ~{item.prepMinutes} min
              </span>
            </span>
          </Show>
        </div>
      </div>
    </button>
  )
}

export function MobilePopularCard({ item, onOpen }: Readonly<{ item: MenuItem; onOpen: () => void }>) {
  return (
    <button
      type="button"
      onClick={onOpen}
      aria-label={item.soldOut ? `${item.name} — out of stock` : `View ${item.name}`}
      className={cn(
        'flex w-[211.766px] shrink-0 snap-start flex-col gap-[7.991px] text-left transition-transform',
        item.soldOut ? 'opacity-60' : 'active:scale-[0.98]',
      )}
    >
      <div className="relative h-[233.742px] overflow-clip rounded-[15.982px] bg-[var(--color-panel-bg)]">
        <ItemPhoto item={item} />
        <Show when={item.soldOut}><SoldOutBadge /></Show>
      </div>
      <div className="flex flex-col gap-[3.996px] text-[var(--color-text-primary)]">
        <span className={cn(DISPLAY, 'block truncate text-[19.978px] leading-[25px] tracking-[-0.4076px]')} style={CASE}>
          {item.name}
        </span>
        <div className="flex items-center gap-[3.996px] tracking-[-0.4076px]">
          <span className="text-[13.985px] font-semibold leading-[18px]" style={CASE}>
            {formatNaira(displayPrice(item))}
          </span>
          <Show when={item.prepMinutes !== null}>
            <MetaDot />
            <span className="flex items-center gap-[3.996px] pr-[5.993px]">
              <img alt="" src={timeLineUrl} width={16} height={16} />
              <span className="text-[13.985px] font-semibold leading-[18px]" style={CASE}>
                ~{item.prepMinutes} min
              </span>
            </span>
          </Show>
        </div>
      </div>
    </button>
  )
}

/* ── Grid cards ──────────────────────────────────────────────────── */

export function DesktopGridCard({ item, onOpen }: Readonly<{ item: MenuItem; onOpen: () => void }>) {
  const variationCount = variationsFor(item).length
  return (
    <button
      type="button"
      onClick={onOpen}
      aria-label={item.soldOut ? `${item.name} — out of stock` : `View ${item.name}`}
      className={cn(
        'group flex min-w-0 flex-col gap-4 rounded-[6px] bg-[var(--color-panel-bg)] text-left',
        item.soldOut ? 'cursor-default opacity-60' : 'cursor-pointer',
      )}
    >
      <div className="relative h-[180px] w-full overflow-clip rounded-[6px] border border-[var(--color-border-subtle)] transition-colors group-hover:border-[var(--color-border-strong)]">
        <ItemPhoto item={item} />
        <Show when={item.soldOut}><SoldOutBadge /></Show>
        <Show when={!item.soldOut && variationCount > 0}>
          <span
            className="absolute right-[6px] top-[6.69px] rounded-[32px] border border-[var(--color-border-subtle)] bg-[var(--color-page-bg)] px-2 py-1 text-[10px] font-medium leading-[normal] text-[var(--color-text-primary)]"
            style={{ fontFeatureSettings: '"lnum" 1, "tnum" 1' }}
          >
            {variationCount} variations
          </span>
        </Show>
      </div>
      <div className="flex flex-col gap-1 pb-4">
        <span className={cn(DISPLAY, 'block truncate text-[20px] leading-5 text-[var(--color-text-muted)]')}>{item.name}</span>
        <div className="flex items-center gap-[3.996px] whitespace-nowrap tracking-[-0.4076px]">
          <span className="text-[14px] font-bold leading-5 tracking-normal text-[var(--color-text-primary)]">
            ₦ {formatAmount(displayPrice(item))}
          </span>
          <Show when={item.prepMinutes !== null}>
            <MetaDot />
            <span className="flex min-w-0 items-center gap-[3.996px]">
              <img alt="" src={clockUrl} width={16} height={16} />
              <span className="truncate text-[13.985px] font-semibold leading-[18px] text-[var(--color-text-muted)]">
                ~{item.prepMinutes} min
              </span>
            </span>
          </Show>
        </div>
      </div>
    </button>
  )
}

export function MobileGridCard({ item, onOpen }: Readonly<{ item: MenuItem; onOpen: () => void }>) {
  const variationCount = variationsFor(item).length
  return (
    <button
      type="button"
      onClick={onOpen}
      aria-label={item.soldOut ? `${item.name} — out of stock` : `View ${item.name}`}
      className={cn(
        'flex min-w-0 flex-col gap-[12.205px] text-left transition-transform',
        item.soldOut ? 'opacity-60' : 'active:scale-[0.98]',
      )}
    >
      <div className="relative h-[180px] w-full overflow-clip rounded-[6px] border border-[var(--color-border-subtle)] bg-[var(--color-page-bg)]">
        <ItemPhoto item={item} />
        <Show when={item.soldOut}><SoldOutBadge /></Show>
        <Show when={!item.soldOut && variationCount > 0}>
          <span
            className="absolute right-[6px] top-[6.69px] rounded-[32px] border border-[var(--color-border-subtle)] bg-[var(--color-page-bg)] px-2 py-1 text-[10px] font-medium leading-[normal] text-[var(--color-text-primary)]"
            style={{ fontFeatureSettings: '"lnum" 1, "tnum" 1' }}
          >
            {variationCount} variations
          </span>
        </Show>
      </div>
      <div className="flex flex-col gap-[12.205px] whitespace-nowrap leading-[13.73px] tracking-[-0.0524px]">
        <span className={cn(DISPLAY, 'block truncate text-[16px] text-[var(--color-text-primary)]')}>{item.name}</span>
        <div className="flex items-center gap-[6.102px] font-medium" style={NUMS}>
          <span className="flex items-baseline text-[var(--color-text-primary)]">
            <span className="text-[7.872px]">₦</span>
            <span className="text-[12.205px]">{formatWhole(displayPrice(item))}</span>
          </span>
        </div>
      </div>
    </button>
  )
}

/* ── Mobile floating actions ─────────────────────────────────────── */

export function CallWaiterFab({
  onClick,
  label = 'Call waiter',
  pulsing,
}: Readonly<{ onClick: () => void; label?: string; pulsing?: boolean }>) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="relative flex items-center gap-2.5 rounded-full bg-[var(--color-brand-primary)] py-3 pl-[18px] pr-5 text-[15px] font-semibold leading-5 text-white drop-shadow-[0px_8px_12px_rgba(0,0,0,0.18)] transition-transform active:scale-[0.97]"
    >
      <span className="relative flex size-5">
        <img alt="" src={bellFabUrl} width={20} height={20} className={cn(pulsing && 'motion-safe:animate-[menu-ring_1.6s_ease-in-out_infinite]')} />
      </span>
      {label}
    </button>
  )
}

type IndicatorProps = {
  count: number
  onView: () => void
  onEdit: () => void
  onCheckout: () => void
}

const TOOLBAR =
  'flex h-12 items-center justify-between rounded-full bg-[#1e1f21] py-2 pl-4 pr-2 shadow-[0px_0px_1px_0px_rgba(30,31,33,0.31),0px_8px_12px_0px_rgba(30,31,33,0.15)] motion-safe:animate-[menu-rise-in_260ms_ease-out]'
const TOOL_BTN = 'flex h-8 items-center justify-center gap-2 rounded-full px-3 text-[14px] font-medium leading-[21.6px] tracking-[-0.09px] transition-colors'

const ordersLabel = (n: number) => `${n} ${n === 1 ? 'order' : 'orders'} added`

/** Floating cart indicator (desktop): "6 orders added · View orders · Edit · Checkout". */
export function CartIndicatorDesktop({ count, onView, onEdit, onCheckout }: Readonly<IndicatorProps>) {
  return (
    <div role="region" aria-label="Cart" className={cn(TOOLBAR, 'gap-6')}>
      <span key={count} className="text-[14px] font-semibold leading-[21.6px] tracking-[-0.09px] text-white whitespace-nowrap">
        {ordersLabel(count)}
      </span>
      <div className="flex items-center gap-1">
        <button type="button" onClick={onView} className={cn(TOOL_BTN, 'bg-[#333538] text-white hover:bg-[#3f4145]')}>
          View orders
        </button>
        <button type="button" onClick={onEdit} className={cn(TOOL_BTN, 'bg-[#333538] text-white hover:bg-[#3f4145]')}>
          <img alt="" src={pencilUrl} width={16} height={16} />
          Edit
        </button>
        <button type="button" onClick={onCheckout} className={cn(TOOL_BTN, 'bg-white text-[#1e1f21] hover:bg-[#ececec]')}>
          Checkout
        </button>
      </div>
    </div>
  )
}

/** Floating cart indicator (mobile): count + view / edit icons + Checkout. */
export function CartIndicatorMobile({ count, onView, onEdit, onCheckout }: Readonly<IndicatorProps>) {
  return (
    <div role="region" aria-label="Cart" className={cn(TOOLBAR, 'w-full')}>
      <span className="text-[14px] font-semibold leading-[21.6px] tracking-[-0.09px] text-white whitespace-nowrap">
        {ordersLabel(count)}
      </span>
      <div className="flex items-center gap-1">
        <button type="button" aria-label="View orders" onClick={onView} className={cn(TOOL_BTN, 'bg-[#333538]')}>
          <img alt="" src={eyeUrl} width={16} height={16} />
        </button>
        <button type="button" aria-label="Edit orders" onClick={onEdit} className={cn(TOOL_BTN, 'bg-[#333538]')}>
          <img alt="" src={pencilUrl} width={16} height={16} />
        </button>
        <button type="button" onClick={onCheckout} className={cn(TOOL_BTN, 'bg-[#333538] text-white')}>
          Checkout
        </button>
      </div>
    </div>
  )
}
