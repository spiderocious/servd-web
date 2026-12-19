import { cn } from '@shared/utils/cn'
import {
  checkLgUrl,
  chevronSmUrl,
  closeMutedUrl,
  foodPlaceholderUrl,
  minusSmUrl,
  plusSmUrl,
  stepperMinusUrl,
  stepperPlusUrl,
  trashUrl,
} from '@ui/assets/menu'
import { Repeat, Show } from 'meemaw'
import { useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { ApiError } from '@shared/types/api-error'
import { resolveError } from '@shared/api/codes'
import { apiClient } from '@shared/services/api-client'
import { EP } from '@shared/constants/endpoints'
import { formatMoney, parseMoneyAmount } from '@shared/utils/money'
import { launchPayment } from '@shared/services/payment-launcher'
import type { OrderView, PaymentView } from '../../types/guest'
import { DISPLAY } from './menu-parts'
import { useOrderTrack, type OrderPhase } from './use-order-track'
import {
  describeLine,
  formatNaira,
  sidePrice,
  sidesFor,
  unitPrice,
  variationPrice,
  variationsFor,
  type Cart,
  type MenuItem,
} from './use-cart'

const SHADOW_L =
  'shadow-[0px_72px_128px_0px_#0000000f,0px_32px_56px_0px_#0000000a,0px_16px_30px_0px_#0000000a,0px_9px_16px_0px_#00000008,0px_2px_4px_0px_#00000005,0px_4px_8px_0px_#00000005,0px_0px_0px_1px_#0505050a]'
const NUMS = { fontFeatureSettings: '"lnum" 1, "tnum" 1' } as const

/* ── Overlay shell ───────────────────────────────────────────────── */

function useOverlayBehaviour(onClose: () => void) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = prev
    }
  }, [onClose])
}

/**
 * Blurred scrim + panel. Desktop: centred. Mobile: pinned to the bottom edge.
 * `floatingClose` renders the round close button above the panel (meal view).
 */
function Overlay({
  label,
  onClose,
  isDesktop,
  floatingClose,
  desktopWidth,
  children,
}: Readonly<{
  label: string
  onClose: () => void
  isDesktop: boolean
  floatingClose?: boolean
  desktopWidth: string
  children: ReactNode
}>) {
  useOverlayBehaviour(onClose)
  return (
    <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label={label}>
      <div
        aria-hidden="true"
        onClick={onClose}
        className="absolute inset-0 bg-[#22222229] backdrop-blur-[4px] motion-safe:animate-[menu-fade-in_200ms_ease-out]"
      />
      <div
        className={cn(
          'pointer-events-none absolute flex flex-col items-end gap-4',
          isDesktop
            ? cn('left-1/2 top-1/2 max-h-[calc(100dvh-48px)] -translate-x-1/2 -translate-y-1/2', desktopWidth)
            : 'inset-x-0 bottom-0 max-h-[94dvh]',
        )}
      >
        <Show when={!!floatingClose}>
          <button
            type="button"
            aria-label="Close"
            onClick={onClose}
            className="pointer-events-auto flex size-8 shrink-0 items-center justify-center rounded-[40px] bg-white transition-transform hover:scale-105 motion-safe:animate-[menu-fade-in_200ms_ease-out]"
          >
            <img alt="" src={closeMutedUrl} width={16} height={16} />
          </button>
        </Show>
        <div
          className={cn(
            'pointer-events-auto flex min-h-0 w-full flex-col overflow-hidden bg-white',
            SHADOW_L,
            isDesktop
              ? 'rounded-[24px] motion-safe:animate-[menu-pop-in_240ms_cubic-bezier(0.2,0.9,0.3,1)]'
              : 'rounded-t-[24px] pb-[env(safe-area-inset-bottom)] motion-safe:animate-[menu-sheet-in_280ms_cubic-bezier(0.2,0.9,0.3,1)]',
          )}
        >
          {children}
        </div>
      </div>
    </div>
  )
}

/* ── Meal view ───────────────────────────────────────────────────── */

type Picker = 'variation' | 'sides' | null

function OptionRow({
  title,
  hint,
  open,
  onToggle,
  children,
  last,
}: Readonly<{
  title: string
  hint: string
  open: boolean
  onToggle: () => void
  children: ReactNode
  last?: boolean
}>) {
  return (
    <div className={cn(!last && 'border-b border-[#05050512]')}>
      <button
        type="button"
        aria-expanded={open}
        onClick={onToggle}
        className="flex w-full items-center justify-end gap-12 bg-[#fafafa] p-4 text-left transition-colors hover:bg-[#f4f4f4]"
      >
        <span className="flex min-w-0 flex-1 flex-col gap-1 text-[14px] leading-5 tracking-[-0.09px]">
          <span className="text-[#0a0a0a]">{title}</span>
          <span className="truncate text-[#737373]">{hint}</span>
        </span>
        <img
          alt=""
          src={chevronSmUrl}
          width={16}
          height={16}
          className={cn('shrink-0 transition-transform duration-200', open ? 'rotate-90' : '-rotate-90')}
        />
      </button>
      <Show when={open}>
        <div className="border-t border-[#05050512] bg-white p-1 motion-safe:animate-[menu-rise-in_180ms_ease-out]">
          {children}
        </div>
      </Show>
    </div>
  )
}

function OptionItem({
  label,
  price,
  selected,
  onSelect,
  role,
  soldOut,
}: Readonly<{ label: string; price: string; selected: boolean; onSelect: () => void; role: 'radio' | 'checkbox'; soldOut?: boolean }>) {
  return (
    <button
      type="button"
      role={role}
      aria-checked={selected}
      aria-disabled={soldOut}
      disabled={soldOut}
      onClick={onSelect}
      className={cn(
        'flex w-full items-center gap-2.5 rounded-[6px] py-4 pl-3 pr-2 text-left text-[14px] leading-[21.6px] tracking-[-0.09px] transition-colors',
        soldOut ? 'cursor-not-allowed opacity-50' : selected ? 'bg-[#e9f2fe]' : 'hover:bg-[#f7f8f9]',
      )}
    >
      <span className={cn('flex-1', selected && !soldOut ? 'text-[#1868db]' : 'text-[#292a2e]')}>{label}</span>
      <span className="whitespace-nowrap text-[#5b687b]">{soldOut ? 'Out of stock' : price}</span>
    </button>
  )
}

type MealViewProps = {
  item: MenuItem
  isDesktop: boolean
  onClose: () => void
  onAdd: (variationId: string, sideIds: string[], qty: number) => void
}

// @figma-node — Guest · Item detail (overlay/sheet state within Menu/Browse 2036:722 — no standalone Figma frame)
export function MealView({ item, isDesktop, onClose, onAdd }: Readonly<MealViewProps>) {
  const variations = variationsFor(item)
  const sides = sidesFor(item)
  const [variationId, setVariationId] = useState<string | null>(null)
  const [sideIds, setSideIds] = useState<string[]>([])
  const [qty, setQty] = useState(1)
  const [picker, setPicker] = useState<Picker>(null)

  const price = unitPrice(item, variationId, sideIds)
  const selectedVariation = variations.find((v) => v.id === variationId)
  // A variation is required only when the item actually has any — most items price straight off
  // basePrice and have none (GuestItem.variations is empty, never null — FLAG-22). Blocked
  // entirely once soldOut (base item, or every variation, is out) — see product-gap.md #7.
  const anyVariationAvailable = variations.length === 0 || variations.some((v) => !v.soldOut)
  const canAdd = !item.soldOut && anyVariationAvailable && (variations.length === 0 || (variationId !== null && !selectedVariation?.soldOut))
  const variationLabel = variations.find((v) => v.id === variationId)?.label
  const sideLabels = sides.filter((s) => sideIds.includes(s.id)).map((s) => s.label)

  const toggleSide = (id: string) => {
    if (sides.find((s) => s.id === id)?.soldOut) return
    setSideIds((ids) => (ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]))
  }

  return (
    <Overlay label={item.name} onClose={onClose} isDesktop={isDesktop} floatingClose desktopWidth="w-[450px]">
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
        <div className="flex flex-col gap-4 px-4 pt-4">
          <Show when={!!item.tag}>
            <div className="flex items-center gap-2">
              <span
                className="rounded-[32px] bg-[#f5f5f5] px-4 py-1 text-[12px] font-medium leading-5 text-[#0a0a0a]"
                style={NUMS}
              >
                {item.tag}
              </span>
            </div>
          </Show>
          <div className="relative h-[244px] w-full shrink-0 overflow-clip rounded-[8px] bg-[#f5f5f5]">
            {item.photoUrl ? (
              <img alt="" src={item.photoUrl} className="absolute inset-0 size-full object-cover" />
            ) : (
              <img
                alt=""
                src={foodPlaceholderUrl}
                width={24.9993}
                height={29.6112}
                className="absolute left-[calc(50%+0.5px)] top-1/2 max-w-none -translate-x-1/2 -translate-y-1/2"
              />
            )}
          </div>
        </div>

        <div className="flex flex-col gap-1 px-4 pt-4">
          <h2 className={cn(DISPLAY, 'text-[16px] leading-[21px] text-[#0a0a0a]')}>{item.name}</h2>
          <p className="text-[14px] font-medium leading-[21px] tracking-[-0.09px] text-[#737373] tabular-nums">
            ₦ {formatNaira(price).slice(1)}
          </p>
        </div>

        <Show when={variations.length > 0 || sides.length > 0}>
          <div className="p-4">
            <div className="overflow-clip rounded-[8px] border border-[#05050512]">
              <Show when={variations.length > 0}>
                <OptionRow
                  title="Variation"
                  hint={variationLabel ?? 'Required'}
                  open={picker === 'variation'}
                  onToggle={() => setPicker((p) => (p === 'variation' ? null : 'variation'))}
                  last={sides.length === 0}
                >
                  <div role="radiogroup" aria-label="Variation">
                    <Repeat each={variations}>
                      {(v) => (
                        <OptionItem
                          key={v.id}
                          role="radio"
                          label={v.label}
                          price={formatNaira(variationPrice(v) ?? 0).replace('.00', '')}
                          selected={v.id === variationId}
                          soldOut={v.soldOut}
                          onSelect={() => {
                            if (v.soldOut) return
                            setVariationId(v.id)
                            setPicker(null)
                          }}
                        />
                      )}
                    </Repeat>
                  </div>
                </OptionRow>
              </Show>
              <Show when={sides.length > 0}>
                <OptionRow
                  title="Sides"
                  hint={sideLabels.length ? sideLabels.join(', ') : 'Optional'}
                  open={picker === 'sides'}
                  onToggle={() => setPicker((p) => (p === 'sides' ? null : 'sides'))}
                  last
                >
                  <div role="group" aria-label="Sides">
                    <Repeat each={sides}>
                      {(s) => (
                        <OptionItem
                          key={s.id}
                          role="checkbox"
                          label={s.label}
                          price={`+${formatNaira(sidePrice(s)).replace('.00', '')}`}
                          selected={sideIds.includes(s.id)}
                          soldOut={s.soldOut}
                          onSelect={() => toggleSide(s.id)}
                        />
                      )}
                    </Repeat>
                  </div>
                </OptionRow>
              </Show>
            </div>
          </div>
        </Show>
      </div>

      <div className="flex shrink-0 items-start justify-center gap-4 bg-white p-4">
        <div className="flex h-10 w-[129px] shrink-0 items-center justify-center gap-4">
          <button
            type="button"
            aria-label="Decrease quantity"
            disabled={qty <= 1}
            onClick={() => setQty((q) => Math.max(1, q - 1))}
            className="flex size-10 shrink-0 items-center justify-center rounded-[28px] bg-[#f1f2f4] transition-opacity disabled:opacity-50"
          >
            <img alt="" src={stepperMinusUrl} width={24} height={24} />
          </button>
          <span
            aria-live="polite"
            className="min-w-0 flex-1 text-center text-[14px] font-medium leading-[21.6px] tracking-[-0.09px] text-[#1d1f26] tabular-nums"
          >
            {qty}
          </span>
          <button
            type="button"
            aria-label="Increase quantity"
            onClick={() => setQty((q) => Math.min(99, q + 1))}
            className="flex size-10 shrink-0 items-center justify-center rounded-[28px] bg-[#1e3a8a] transition-transform active:scale-95"
          >
            <img alt="" src={stepperPlusUrl} width={24} height={24} />
          </button>
        </div>
        <button
          type="button"
          disabled={!canAdd}
          onClick={() => canAdd && onAdd(variationId ?? '', sideIds, qty)}
          title={canAdd ? undefined : item.soldOut || !anyVariationAvailable ? 'This item is out of stock' : 'Pick a variation first'}
          className={cn(
            'flex h-10 min-w-0 flex-1 items-center justify-center rounded-[32px] px-4 text-[14px] font-medium leading-5 tracking-[-0.09px] transition-colors',
            canAdd
              ? 'bg-[#1e3a8a] text-white hover:bg-[var(--color-brand-primary-hover)]'
              : 'cursor-not-allowed bg-[#f2f2f2] text-[#acacac]',
          )}
        >
          <span className="truncate">{item.soldOut || !anyVariationAvailable ? 'Out of stock' : 'Add to cart'}</span>
        </button>
      </div>
    </Overlay>
  )
}

/* ── Cart ────────────────────────────────────────────────────────── */

function HeaderButton({ label, icon, onClick, disabled }: Readonly<{ label: string; icon: ReactNode; onClick: () => void; disabled?: boolean }>) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      disabled={disabled}
      className="flex size-8 items-center justify-center rounded-[40px] bg-[#f8f9f9] transition-colors hover:bg-[#eef0f0] disabled:invisible"
    >
      {icon}
    </button>
  )
}

function LineStepper({ qty, onChange, name }: Readonly<{ qty: number; onChange: (q: number) => void; name: string }>) {
  return (
    <div className="flex h-9 w-[98px] shrink-0 items-center justify-center gap-2 rounded-[32px] bg-[#f5f5f5] px-1">
      <button
        type="button"
        aria-label={qty === 1 ? `Remove ${name}` : `Decrease ${name}`}
        onClick={() => onChange(qty - 1)}
        className="flex size-7 items-center justify-center rounded-full transition-colors hover:bg-[#ebebeb]"
      >
        <img alt="" src={minusSmUrl} width={13.444} height={1.5} />
      </button>
      <span className="w-[26px] text-center text-[14px] font-medium leading-5 text-[#0a0a0a]" style={NUMS}>
        {qty}
      </span>
      <button
        type="button"
        aria-label={`Increase ${name}`}
        onClick={() => onChange(Math.min(99, qty + 1))}
        className="flex size-7 items-center justify-center rounded-full transition-colors hover:bg-[#ebebeb]"
      >
        <img alt="" src={plusSmUrl} width={13.444} height={13.444} />
      </button>
    </div>
  )
}

function NoteBox({ note, onChange }: Readonly<{ note: string; onChange: (n: string) => void }>) {
  const [editing, setEditing] = useState(false)
  const ref = useRef<HTMLTextAreaElement>(null)
  useEffect(() => {
    if (editing) ref.current?.focus()
  }, [editing])

  const open = editing || note.length > 0
  return (
    <div
      className={cn(
        'flex w-full flex-col gap-px rounded-[8px] bg-[#f5f5f5] py-4 pl-4 pr-8 text-[14px] leading-5',
        !open && 'cursor-text transition-colors hover:bg-[#efefef]',
      )}
      onClick={() => setEditing(true)}
    >
      <label htmlFor="cart-note" className="font-medium text-[#0a0a0a]">
        Add note
      </label>
      {open ? (
        <textarea
          id="cart-note"
          ref={ref}
          rows={2}
          value={note}
          maxLength={240}
          onChange={(e) => onChange(e.target.value)}
          onBlur={() => setEditing(false)}
          placeholder="Leave a note for the kitchen"
          className="field-sizing-content min-h-5 resize-none bg-transparent text-[#0a0a0a] outline-none placeholder:text-[#737373]"
        />
      ) : (
        <button id="cart-note" type="button" className="text-left text-[#737373]">
          Leave a note for the kitchen
        </button>
      )}
    </div>
  )
}

function EmptyBasket({ onBrowse }: Readonly<{ onBrowse: () => void }>) {
  return (
    <div className="flex flex-col items-center gap-5 px-6 pb-8 pt-6 text-center">
      <div className="flex size-[88px] items-center justify-center rounded-full border border-[#05050512] bg-[#f5f5f5]">
        <img alt="" src={foodPlaceholderUrl} width={24.9993} height={29.6112} />
      </div>
      <div className="flex flex-col gap-1.5">
        <p className={cn(DISPLAY, 'text-[22px] leading-[26px] text-[#0a0a0a]')}>Your basket is empty</p>
        <p className="mx-auto max-w-[280px] text-[14px] leading-5 text-[#737373]">
          Pick a meal from the menu and it’ll show up here, ready to send to the kitchen.
        </p>
      </div>
      <button
        type="button"
        onClick={onBrowse}
        className="flex h-10 items-center justify-center rounded-[32px] bg-[#1e3a8a] px-5 text-[14px] font-medium leading-5 tracking-[-0.09px] text-white transition-colors hover:bg-[var(--color-brand-primary-hover)]"
      >
        Browse the menu
      </button>
    </div>
  )
}

const TRACK_COPY: Record<OrderPhase, { title: string; body: string }> = {
  incoming: { title: 'Order sent to the kitchen', body: 'The kitchen will start on it shortly.' },
  preparing: { title: 'Your order is being prepared', body: "We'll bring it to your table as soon as it's ready." },
  ready: { title: 'Your order is ready', body: 'A waiter is bringing it to your table now.' },
  served: { title: 'Order served', body: 'Enjoy your meal!' },
  voided: { title: 'Order cancelled', body: 'This order was voided by the restaurant. Ask a waiter if you have questions.' },
}

function OrderPlaced({
  order,
  onPay,
  payBusy,
  payError,
  onDone,
}: Readonly<{
  order: OrderView
  onPay: (order: OrderView) => void
  payBusy: boolean
  payError: string | null
  onDone: () => void
}>) {
  const count = order.lines.reduce((n, l) => n + l.qty, 0)
  // Real order lifecycle has no SSE for guests (GET /stream is staff-only), so this polls
  // GET /orders/ref/:ref/track — see use-order-track.ts.
  const { phase } = useOrderTrack(order.ref)
  const copy = TRACK_COPY[phase ?? 'incoming']

  return (
    <div className="flex flex-col items-center gap-5 px-6 pb-8 pt-6 text-center motion-safe:animate-[menu-rise-in_260ms_ease-out]">
      <div className="flex size-[88px] items-center justify-center rounded-full bg-[#ecf7f0]">
        <span className="flex size-14 items-center justify-center rounded-full bg-[#157f3d] motion-safe:animate-[menu-pop-in_320ms_cubic-bezier(0.2,1.4,0.4,1)]">
          <img alt="" src={checkLgUrl} width={28} height={28} />
        </span>
      </div>
      <div className="flex flex-col gap-1.5">
        <p className={cn(DISPLAY, 'text-[22px] leading-[26px] text-[#0a0a0a]')}>{copy.title}</p>
        <p className="mx-auto max-w-[300px] text-[14px] leading-5 text-[#737373]">
          {count} {count === 1 ? 'item' : 'items'} · {formatMoney(order.total)}. {copy.body}
        </p>
      </div>
      <div className="flex flex-col gap-2">
        <Show when={!!payError}>
          <p className="max-w-[300px] text-[13px] leading-[18px] text-[#b91c1c]">{payError}</p>
        </Show>
        <button
          type="button"
          onClick={() => onPay(order)}
          disabled={payBusy}
          className="flex h-10 items-center justify-center rounded-[32px] bg-[#1e3a8a] px-5 text-[14px] font-medium leading-5 tracking-[-0.09px] text-white transition-colors hover:bg-[var(--color-brand-primary-hover)] disabled:opacity-60"
        >
          {payBusy ? 'Starting…' : 'Pay now'}
        </button>
        <button
          type="button"
          onClick={onDone}
          className="flex h-10 items-center justify-center rounded-[32px] px-5 text-[14px] font-medium leading-5 tracking-[-0.09px] text-[#0a0a0a] transition-colors hover:bg-[#f5f5f5]"
        >
          Back to the menu
        </button>
      </div>
    </div>
  )
}

type CartPanelProps = {
  tableToken: string
  cart: Cart
  getItem: (id: string) => MenuItem
  isDesktop: boolean
  onClose: () => void
}

type CheckoutStatus =
  | { kind: 'idle' }
  | { kind: 'placing' }
  | { kind: 'error'; message: string }
  | { kind: 'placed'; order: OrderView }

// @figma-node — Guest · Cart / basket (overlay/sheet state within Menu/Browse 2036:722 — no standalone Figma frame; web checkout-drawer design exists only in the hotel room-service variant 2330:2905)
export function CartPanel({ tableToken, cart, getItem, isDesktop, onClose }: Readonly<CartPanelProps>) {
  const [status, setStatus] = useState<CheckoutStatus>({ kind: 'idle' })
  const [payBusy, setPayBusy] = useState(false)
  const [payError, setPayError] = useState<string | null>(null)
  const empty = cart.lines.length === 0

  const checkout = async () => {
    setStatus({ kind: 'placing' })
    try {
      const order = await apiClient.post<OrderView>(
        EP.GUEST_ORDER(tableToken),
        {
          lines: cart.lines.map((l) => ({
            itemId: l.itemId,
            variationId: l.variationId || undefined,
            sideIds: l.sideIds,
            qty: l.qty,
          })),
          note: cart.note || undefined,
        },
        { skipAuth: true },
      )
      cart.clear()
      setStatus({ kind: 'placed', order })
    } catch (err) {
      const message = err instanceof ApiError ? resolveError(err).message : 'Could not send your order. Please try again.'
      setStatus({ kind: 'error', message })
    }
  }

  // FLAG-23: real guest-initiated charge — creates a pending PaymentRow so the subsequent provider
  // webhook (real or mock) has something to find and actually flip the order to paid.
  const pay = async (order: OrderView) => {
    setPayBusy(true)
    setPayError(null)
    try {
      const payment = await apiClient.post<PaymentView>(
        EP.GUEST_ORDER_PAY(tableToken),
        { ref: order.ref },
        { skipAuth: true },
      )
      launchPayment({
        ref: payment.ref,
        hostedUrl: payment.hostedUrl,
        amountMinor: Number(parseMoneyAmount(payment.amount.amount)),
        currencyCode: payment.amount.currencyCode,
      })
    } catch (err) {
      setPayError(err instanceof ApiError ? resolveError(err).message : 'Could not start payment. Please try again.')
    } finally {
      setPayBusy(false)
    }
  }

  if (status.kind === 'placed') {
    return (
      <Overlay label="Order sent" onClose={onClose} isDesktop={isDesktop} desktopWidth="w-[478px]">
        <div className="flex h-16 shrink-0 items-center justify-between p-4">
          <HeaderButton label="Close" onClick={onClose} icon={<img alt="" src={closeMutedUrl} width={16} height={16} />} />
          <span className="size-8" />
        </div>
        <OrderPlaced order={status.order} onPay={pay} payBusy={payBusy} payError={payError} onDone={onClose} />
      </Overlay>
    )
  }

  return (
    <Overlay label="Your basket" onClose={onClose} isDesktop={isDesktop} desktopWidth="w-[478px]">
      <div className="flex h-16 shrink-0 items-center justify-between p-4">
        <HeaderButton label="Close" onClick={onClose} icon={<img alt="" src={closeMutedUrl} width={16} height={16} />} />
        <h2 className={cn(DISPLAY, 'text-[16px] leading-[21px] text-[#0a0a0a]')} style={{ fontFeatureSettings: '"lnum" 1, "pnum" 1' }}>
          Your basket
        </h2>
        <HeaderButton
          label="Empty basket"
          onClick={cart.clear}
          disabled={empty}
          icon={<img alt="" src={trashUrl} width={14.667} height={14.944} />}
        />
      </div>

      {empty ? (
        <EmptyBasket onBrowse={onClose} />
      ) : (
        <>
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain border-b border-[#05050512] p-4">
            <ul className="flex flex-col gap-4">
              <Repeat each={cart.lines}>
                {(line) => {
                  const { item, options, total } = describeLine(line, getItem)
                  return (
                    <li
                      key={line.key}
                      className="flex items-center gap-4 border-b-[0.5px] border-[#05050512] pb-4 motion-safe:animate-[menu-rise-in_220ms_ease-out]"
                    >
                      <div className="flex min-w-0 flex-1 flex-col gap-3.5">
                        <div className="flex flex-col gap-px">
                          <p className={cn(DISPLAY, 'truncate text-[16px] leading-5 text-[#0a0a0a]')}>{item.name}</p>
                          <p className="truncate text-[14px] leading-5 text-[#737373]">{options}</p>
                        </div>
                        <p className="text-[14px] font-medium leading-5 text-[#5e5e5e] tabular-nums">{formatNaira(total)}</p>
                      </div>
                      <LineStepper qty={line.qty} name={item.name} onChange={(q) => cart.setQty(line.key, q)} />
                    </li>
                  )
                }}
              </Repeat>
            </ul>
            <div className="mt-4">
              <NoteBox note={cart.note} onChange={cart.setNote} />
            </div>
          </div>

          <dl className="flex shrink-0 flex-col gap-2 p-4 text-[14px] leading-5 tabular-nums">
            <div className="flex items-center justify-between text-[#737373]">
              <dt>Subtotal</dt>
              <dd>{formatNaira(cart.subtotal)}</dd>
            </div>
            <p className="text-[12px] leading-4 text-[#9a9a9a]">Taxes and fees are calculated after you send your order.</p>
          </dl>

          <Show when={status.kind === 'error'}>
            <p className="shrink-0 px-4 pb-2 text-[13px] leading-5 text-[#b42318]">
              {status.kind === 'error' ? status.message : ''}
            </p>
          </Show>

          <div className="shrink-0 p-4">
            <button
              type="button"
              onClick={checkout}
              disabled={status.kind === 'placing'}
              className="flex h-10 w-full items-center justify-center gap-2 rounded-[32px] bg-[#1e3a8a] px-4 text-[14px] font-medium leading-5 tracking-[-0.09px] text-white transition-colors hover:bg-[var(--color-brand-primary-hover)] disabled:cursor-progress disabled:opacity-90"
            >
              <Show when={status.kind === 'placing'}>
                <span aria-hidden="true" className="size-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
              </Show>
              {status.kind === 'placing' ? 'Sending to the kitchen…' : 'Send order'}
            </button>
          </div>
        </>
      )}
    </Overlay>
  )
}
