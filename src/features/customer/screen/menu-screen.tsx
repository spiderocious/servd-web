import { Repeat, Show } from 'meemaw'
import { useCallback, useEffect, useMemo, useState } from 'react'
import type { CSSProperties } from 'react'
import { useParams } from 'react-router-dom'
import { apiClient } from '@shared/services/api-client'
import { EP } from '@shared/constants/endpoints'
import type { CallReasonView } from '../types/guest'
import {
  AppearancePopover,
  AppearanceSheet,
  CallWaiterModal,
  CallWaiterSheet,
  WaiterStatusModal,
  type Appearance,
} from './parts/menu-overlays'
import {
  CallWaiterFab,
  DesktopCategoryChips,
  DesktopGridCard,
  DesktopHeader,
  DesktopPopularCard,
  MobileCategoryChips,
  MobileGridCard,
  MobileHeader,
  MobilePopularCard,
  CartIndicatorDesktop,
  CartIndicatorMobile,
  PopularHeading,
  type Category,
} from './parts/menu-parts'
import { CartPanel, MealView } from './parts/menu-cart'
import { useCart, useMenu } from './parts/use-cart'
import { useWaiterCall } from './parts/use-waiter-call'

const APPEARANCE_KEY = 'servd.menu.appearance'
const DESKTOP_QUERY = '(min-width: 768px)'
const DARK_QUERY = '(prefers-color-scheme: dark)'

function useMediaQuery(query: string) {
  const [matches, setMatches] = useState(() => window.matchMedia(query).matches)
  useEffect(() => {
    const mql = window.matchMedia(query)
    const onChange = () => setMatches(mql.matches)
    mql.addEventListener('change', onChange)
    return () => mql.removeEventListener('change', onChange)
  }, [query])
  return matches
}

function useAppearance() {
  const [appearance, setAppearance] = useState<Appearance>(() => {
    const saved = window.localStorage.getItem(APPEARANCE_KEY)
    return saved === 'dark' || saved === 'system' ? saved : 'light'
  })
  const systemDark = useMediaQuery(DARK_QUERY)
  const resolved = appearance === 'system' ? (systemDark ? 'dark' : 'light') : appearance

  const update = useCallback((next: Appearance) => {
    setAppearance(next)
    window.localStorage.setItem(APPEARANCE_KEY, next)
  }, [])

  return { appearance, resolved, setAppearance: update }
}

/* Menu-only colours that aren't global tokens yet (Figma: nav-item-active, badge-bg, kbd-bg). */
const MENU_VARS: Record<'light' | 'dark', CSSProperties> = {
  light: {
    '--menu-nav-active': '#e4e4e1',
    '--menu-badge-bg': '#dce6fb',
    '--menu-kbd-bg': '#efefed',
  } as CSSProperties,
  dark: {
    '--menu-nav-active': '#2a2926',
    '--menu-badge-bg': '#1c2a4f',
    '--menu-kbd-bg': '#232220',
  } as CSSProperties,
}

type Overlay = 'none' | 'appearance' | 'callForm' | 'status' | 'cart' | 'meal'

/**
 * @figma-screen Guest · Menu / Browse (storefront)
 * @figma-node   2036:722
 * @figma-url    https://www.figma.com/design/dsroCp3uKgv0ksHAbiB2en/Servd?node-id=2036-722
 * @figma-mobile 2036:722
 * @figma-web    2036:3458
 * @figma-verified 2026-12-18
 * @route /customer/menu/:tableToken
 * @figma-note Guest app is mobile-first — primary node is the mobile storefront (2036:722); the
 *   web/desktop layout is 2036:3458. Both in Figma page "Customers" → section "Customer · New
 *   features" (2036:654). This file hosts several overlay states whose own markers live in
 *   parts/menu-overlays.tsx and parts/menu-cart.tsx (item detail, cart, call-waiter, waiter status,
 *   appearance). A whole hotel "Room service" variant (2320:674 / web 2330:740) is designed but not
 *   built in this screen. Item-detail and cart are overlay/sheet states within Browse, not standalone frames.
 */
export function MenuScreen() {
  const { tableToken } = useParams<{ tableToken: string }>()
  const isDesktop = useMediaQuery(DESKTOP_QUERY)
  const { appearance, resolved, setAppearance } = useAppearance()
  const [overlay, setOverlay] = useState<Overlay>('none')

  const menu = useMenu(tableToken)
  const cart = useCart(tableToken, menu.getItem, (id) => !!menu.categories.some((c) => c.items.some((i) => i.id === id)))
  const { call, request, callAgain, cancel, reset } = useWaiterCall(tableToken)

  const [callReasons, setCallReasons] = useState<CallReasonView[]>([])
  useEffect(() => {
    apiClient
      .get<CallReasonView[]>(EP.REF_CALL_REASONS, { skipAuth: true })
      .then(setCallReasons)
      .catch(() => setCallReasons([]))
  }, [])

  const [mealId, setMealId] = useState<string | null>(null)
  const openMeal = useCallback((id: string) => {
    setMealId(id)
    setOverlay('meal')
  }, [])
  const openCart = useCallback(() => setOverlay('cart'), [])

  // "Popular" is a real derived flag (GuestItem.popular), not a backend category — it still gets
  // its own nav chip and section since the design calls for one, but it isn't a GuestCategory.
  const categories: Category[] = useMemo(
    () => [
      { id: 'popular', label: 'Popular', icon: 'star' },
      ...menu.categories.map((c) => ({ id: c.id, label: c.name })),
    ],
    [menu.categories],
  )
  const [activeCategory, setActiveCategory] = useState('popular')
  const close = useCallback(() => setOverlay('none'), [])

  const reason = useMemo(() => callReasons.find((r) => r.id === call.reasonId), [callReasons, call.reasonId])
  const callActive = call.phase !== 'idle'

  // While a call is in progress the "Call waiter" entry points reopen its status instead of a new form.
  const openCallWaiter = useCallback(() => setOverlay(callActive ? 'status' : 'callForm'), [callActive])

  // A failed call request reverts `call` to idle with `error` set — keep the form open (instead of
  // the status overlay, which only renders for an active call) so the guest sees why nothing
  // happened and can retry. See product-gap.md #12.
  useEffect(() => {
    if (call.error) setOverlay('callForm')
  }, [call.error])

  const selectCategory = useCallback((id: string) => {
    setActiveCategory(id)
    document.getElementById(`menu-${isDesktop ? "d" : "m"}-${id}`)?.scrollIntoView({ behavior: 'smooth', block: "start" })
  }, [isDesktop])

  const fabLabel =
    call.phase === 'finding'
      ? 'Finding a waiter…'
      : call.phase === 'onTheWay'
        ? 'A waiter is on the way'
        : call.phase === 'late'
          ? 'Still on the way'
          : call.phase === 'arrived'
            ? 'Request complete'
            : 'Call waiter'

  const restaurant = {
    name: menu.business?.name ?? 'Menu',
    table: 'This table',
  }

  if (menu.status === 'loading') {
    return <div className="flex min-h-dvh items-center justify-center text-[14px] text-[var(--color-text-muted)]">Loading menu…</div>
  }
  if (menu.status === 'error') {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center gap-2 px-6 text-center">
        <p className="text-[16px] font-medium text-[var(--color-text-primary)]">{menu.errorMessage}</p>
      </div>
    )
  }

  return (
    <div
      data-theme={resolved}
      style={MENU_VARS[resolved]}
      className="min-h-dvh bg-[var(--color-panel-bg)] font-[family-name:var(--font-body)] text-[var(--color-text-primary)] [color-scheme:light] data-[theme=dark]:[color-scheme:dark]"
    >
      {/* ── Desktop / tablet ── */}
      <div className="hidden md:block">
        <div className="sticky top-0 z-30">
          <DesktopHeader
            restaurant={restaurant}
            appearanceOpen={overlay === 'appearance'}
            onAppearance={() => setOverlay((o) => (o === 'appearance' ? 'none' : 'appearance'))}
            onCallWaiter={openCallWaiter}
            onCart={openCart}
            cartCount={cart.count}
            appearanceSlot={
              isDesktop && overlay === 'appearance' ? (
                <AppearancePopover value={appearance} onChange={setAppearance} onClose={close} />
              ) : null
            }
          />
          <DesktopCategoryChips categories={categories} active={activeCategory} onSelect={selectCategory} />
        </div>

        <main className="mx-auto max-w-[1200px] px-6 pb-28 xl:px-0">
          <Show when={menu.popular.length > 0}>
            <section id="menu-d-popular" className="scroll-mt-[220px] pt-8">
              <PopularHeading tone="muted" />
              <div className="grid grid-cols-2 gap-4 pt-[17px] lg:grid-cols-3">
                <Repeat each={menu.popular}>{(item) => <DesktopPopularCard key={item.id} item={item} onOpen={() => openMeal(item.id)} />}</Repeat>
              </div>
            </section>
          </Show>

          <Repeat each={menu.categories}>
            {(category) => (
              <section
                key={category.id}
                id={`menu-d-${category.id}`}
                aria-label={category.name}
                className="grid scroll-mt-[220px] grid-cols-3 gap-4 pt-4 lg:grid-cols-4 xl:grid-cols-5"
              >
                <Repeat each={category.items}>{(item) => <DesktopGridCard key={item.id} item={item} onOpen={() => openMeal(item.id)} />}</Repeat>
              </section>
            )}
          </Repeat>
        </main>

        <Show when={cart.count > 0}>
          <div className="fixed inset-x-0 bottom-6 z-40 flex justify-center px-6">
            <CartIndicatorDesktop count={cart.count} onView={openCart} onEdit={openCart} onCheckout={openCart} />
          </div>
        </Show>
      </div>

      {/* ── Mobile ── */}
      <div className="md:hidden">
        <div className="sticky top-0 z-30 bg-[var(--color-panel-bg)]">
          <MobileHeader onAppearance={() => setOverlay('appearance')} onCart={openCart} cartCount={cart.count} />
          <MobileCategoryChips categories={categories} active={activeCategory} onSelect={selectCategory} />
        </div>

        <main className="pb-[150px]">
          <Show when={menu.popular.length > 0}>
            <section id="menu-m-popular" className="scroll-mt-[110px] py-4 pl-3">
              <PopularHeading tone="primary" />
              <div className="mt-[17px] flex snap-x snap-mandatory gap-[13.985px] overflow-x-auto scroll-pl-3 pr-3 [scrollbar-width:none]">
                <Repeat each={menu.popular}>{(item) => <MobilePopularCard key={item.id} item={item} onOpen={() => openMeal(item.id)} />}</Repeat>
              </div>
            </section>
          </Show>

          <Repeat each={menu.categories}>
            {(category) => (
              <section
                key={category.id}
                id={`menu-m-${category.id}`}
                aria-label={category.name}
                className="grid scroll-mt-[110px] grid-cols-2 gap-x-[12.205px] gap-y-6 px-3 py-[12.205px]"
              >
                <Repeat each={category.items}>{(item) => <MobileGridCard key={item.id} item={item} onOpen={() => openMeal(item.id)} />}</Repeat>
              </section>
            )}
          </Repeat>
        </main>

        <div className="pointer-events-none fixed inset-x-0 bottom-0 z-40 flex flex-col items-center gap-3 px-5 pb-[max(12px,env(safe-area-inset-bottom))]">
          <div className="pointer-events-auto">
            <CallWaiterFab onClick={openCallWaiter} label={fabLabel} pulsing={callActive && call.phase !== 'arrived'} />
          </div>
          <Show when={cart.count > 0}>
            <div className="pointer-events-auto w-full max-w-[335px]">
              <CartIndicatorMobile count={cart.count} onView={openCart} onEdit={openCart} onCheckout={openCart} />
            </div>
          </Show>
        </div>
      </div>

      {/* ── Overlays ── */}
      <Show when={overlay === 'meal' && mealId !== null}>
        {mealId && (
          <MealView
            key={mealId}
            item={menu.getItem(mealId)}
            isDesktop={isDesktop}
            onClose={close}
            onAdd={(variationId, sideIds, qty) => {
              cart.add(mealId, variationId, sideIds, qty)
              close()
            }}
          />
        )}
      </Show>

      <Show when={overlay === 'cart' && !!tableToken}>
        <CartPanel tableToken={tableToken as string} cart={cart} getItem={menu.getItem} isDesktop={isDesktop} onClose={close} />
      </Show>

      <Show when={overlay === 'appearance' && !isDesktop}>
        <AppearanceSheet value={appearance} onChange={setAppearance} onClose={close} />
      </Show>

      <Show when={overlay === 'callForm'}>
        {isDesktop ? (
          <CallWaiterModal
            table={restaurant.table}
            reasons={callReasons}
            error={call.error}
            onClose={close}
            onSubmit={(reasonId, note) => {
              request(reasonId, note)
              setOverlay('status')
            }}
          />
        ) : (
          <CallWaiterSheet
            table={restaurant.table}
            reasons={callReasons}
            error={call.error}
            onClose={close}
            onSubmit={(reasonId, note) => {
              request(reasonId, note)
              setOverlay('status')
            }}
          />
        )}
      </Show>

      <Show when={overlay === 'status' && callActive}>
        <WaiterStatusModal
          call={call}
          table={restaurant.table}
          reason={reason}
          onClose={close}
          onCallAgain={callAgain}
          onCancel={() => {
            cancel()
            close()
          }}
          onDone={() => {
            reset()
            close()
          }}
        />
      </Show>
    </div>
  )
}
