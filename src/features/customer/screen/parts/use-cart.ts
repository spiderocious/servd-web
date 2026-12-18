import { useCallback, useEffect, useMemo, useState } from 'react'
import { apiClient } from '@shared/services/api-client'
import { EP } from '@shared/constants/endpoints'
import { parseMoneyAmount } from '@shared/utils/money'
import type { GuestCategory, GuestItem, GuestMenuView, GuestSide, GuestVariation } from '../../types/guest'

/* ── Real menu fetch ────────────────────────────────────────────────
 * GET /menu/:tableToken nests variations + sides inside each item, unlike the old mock's flat
 * global ITEMS/VARIATIONS/SIDES lookup maps. useMenu() fetches once per tableToken and exposes the
 * same item-by-id lookup shape the presentational components already expect. */

export type MenuItem = GuestItem
export type Variation = GuestVariation
export type Side = GuestSide

const NAIRA = new Intl.NumberFormat('en-NG', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const NAIRA_WHOLE = new Intl.NumberFormat('en-NG', { maximumFractionDigits: 0 })

/** Minor units -> major, as a plain number for display-only arithmetic (cart totals shown to the
 * guest, never sent back to the server — the server recomputes and freezes real totals). */
function toMajor(minor: bigint): number {
  return Number(minor) / 100
}

/** ₦43,580.77 */
export const formatNaira = (n: number) => `₦${NAIRA.format(n)}`
/** 189,000 (no symbol, whole naira) */
export const formatWhole = (n: number) => NAIRA_WHOLE.format(n)
/** 11,546.21 (no symbol) */
export const formatAmount = (n: number) => NAIRA.format(n)

export function variationsFor(item: MenuItem): Variation[] {
  return (item.variations ?? []).filter((v) => v.price !== null)
}

export function sidesFor(item: MenuItem): Side[] {
  return item.sides ?? []
}

/** Display price for the menu grid/popular cards: base price, or the lowest-priced variation. */
export function displayPrice(item: MenuItem): number {
  if (item.basePrice) return toMajor(parseMoneyAmount(item.basePrice.amount))
  if (item.fromPrice) return toMajor(parseMoneyAmount(item.fromPrice.amount))
  return 0
}

/** A variation's own absolute price, or null when it has none (falls back to the item's base). */
export function variationPrice(v: Variation): number | null {
  return v.price ? toMajor(parseMoneyAmount(v.price.amount)) : null
}

export function sidePrice(s: Side): number {
  return toMajor(parseMoneyAmount(s.price.amount))
}

export function unitPrice(item: MenuItem, variationId: string | null, sideIds: string[]): number {
  const base = item.basePrice ? toMajor(parseMoneyAmount(item.basePrice.amount)) : 0
  const variation = (item.variations ?? []).find((v) => v.id === variationId)
  const variationPrice = variation?.price ? toMajor(parseMoneyAmount(variation.price.amount)) : 0
  const sides = (item.sides ?? []).filter((s) => sideIds.includes(s.id))
  const sidesTotal = sides.reduce((sum, s) => sum + toMajor(parseMoneyAmount(s.price.amount)), 0)
  // An item with no variations at all prices from basePrice; one that uses variations prices
  // from the chosen variation only (basePrice is null in that case per the wire contract).
  return (item.basePrice ? base : variationPrice) + sidesTotal
}

type MenuState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; menu: GuestMenuView }

export function useMenu(tableToken: string | undefined) {
  const [state, setState] = useState<MenuState>({ status: 'loading' })

  useEffect(() => {
    if (!tableToken) {
      setState({ status: 'error', message: 'No table found. Please scan the QR code again.' })
      return
    }
    let cancelled = false
    setState({ status: 'loading' })
    apiClient
      .get<GuestMenuView>(EP.GUEST_MENU(tableToken), { skipAuth: true })
      .then((menu) => {
        if (!cancelled) setState({ status: 'ready', menu })
      })
      .catch(() => {
        if (!cancelled) {
          setState({ status: 'error', message: 'Could not load the menu. Please try again.' })
        }
      })
    return () => {
      cancelled = true
    }
  }, [tableToken])

  const items = useMemo(() => {
    if (state.status !== 'ready') return new Map<string, MenuItem>()
    const map = new Map<string, MenuItem>()
    for (const category of state.menu.categories) {
      for (const item of category.items) map.set(item.id, item)
    }
    return map
  }, [state])

  const getItem = useCallback(
    (id: string): MenuItem => {
      const item = items.get(id)
      if (!item) throw new Error(`Unknown menu item: ${id}`)
      return item
    },
    [items],
  )

  const categories: GuestCategory[] = state.status === 'ready' ? state.menu.categories : []
  const popular = useMemo(
    () => categories.flatMap((c) => c.items).filter((i) => i.popular),
    [categories],
  )

  return {
    status: state.status,
    errorMessage: state.status === 'error' ? state.message : null,
    business: state.status === 'ready' ? state.menu.business : null,
    currency: state.status === 'ready' ? state.menu.currency : 'NGN',
    categories,
    popular,
    getItem,
  }
}

/* ── Cart ────────────────────────────────────────────────────────── */

export type CartLine = {
  key: string
  itemId: string
  variationId: string
  sideIds: string[]
  qty: number
}

type CartState = { lines: CartLine[]; note: string }

const STORAGE_KEY_PREFIX = 'servd.menu.cart.'
const EMPTY: CartState = { lines: [], note: '' }

function storageKey(tableToken: string) {
  return `${STORAGE_KEY_PREFIX}${tableToken}`
}

function load(tableToken: string, hasItem: (id: string) => boolean): CartState {
  try {
    const raw = window.localStorage.getItem(storageKey(tableToken))
    if (!raw) return EMPTY
    const parsed = JSON.parse(raw) as CartState
    return { note: parsed.note ?? '', lines: (parsed.lines ?? []).filter((l) => hasItem(l.itemId)) }
  } catch {
    return EMPTY
  }
}

const lineKey = (itemId: string, variationId: string, sideIds: string[]) =>
  [itemId, variationId, [...sideIds].sort().join('+')].join('|')

export function describeLine(line: CartLine, getItem: (id: string) => MenuItem) {
  const item = getItem(line.itemId)
  const variation = variationsFor(item).find((v) => v.id === line.variationId)
  const sides = sidesFor(item).filter((s) => line.sideIds.includes(s.id))
  return {
    item,
    options: [variation?.label, ...sides.map((s) => s.label)].filter(Boolean).join(', '),
    total: unitPrice(item, line.variationId, line.sideIds) * line.qty,
  }
}

export function useCart(tableToken: string | undefined, getItem: (id: string) => MenuItem, hasItem: (id: string) => boolean) {
  const [state, setState] = useState<CartState>(() => (tableToken ? load(tableToken, hasItem) : EMPTY))

  useEffect(() => {
    if (!tableToken) return
    window.localStorage.setItem(storageKey(tableToken), JSON.stringify(state))
  }, [state, tableToken])

  /** Adds a configured item; identical configurations merge into one line. */
  const add = useCallback((itemId: string, variationId: string, sideIds: string[], qty: number) => {
    const key = lineKey(itemId, variationId, sideIds)
    setState((s) => {
      const existing = s.lines.find((l) => l.key === key)
      const lines = existing
        ? s.lines.map((l) => (l.key === key ? { ...l, qty: l.qty + qty } : l))
        : [...s.lines, { key, itemId, variationId, sideIds, qty }]
      return { ...s, lines }
    })
  }, [])

  /** Changes a line's quantity; dropping to 0 removes it. */
  const setQty = useCallback((key: string, qty: number) => {
    setState((s) => ({
      ...s,
      lines: qty <= 0 ? s.lines.filter((l) => l.key !== key) : s.lines.map((l) => (l.key === key ? { ...l, qty } : l)),
    }))
  }, [])

  const setNote = useCallback((note: string) => setState((s) => ({ ...s, note })), [])
  const clear = useCallback(() => setState(EMPTY), [])

  const totals = useMemo(() => {
    const subtotal = state.lines.reduce((sum, l) => sum + describeLine(l, getItem).total, 0)
    return {
      count: state.lines.reduce((n, l) => n + l.qty, 0),
      subtotal,
    }
  }, [state.lines, getItem])

  return { lines: state.lines, note: state.note, ...totals, add, setQty, setNote, clear }
}

export type Cart = ReturnType<typeof useCart>
