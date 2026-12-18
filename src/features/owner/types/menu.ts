import type { Money } from '@shared/utils/money'

export interface MenuGroup {
  id: string
  branchId: string | null
  name: string
  color: string | null
  zOrder: number
  live: boolean
  schedule: string
  createdAt: string
}

export interface MenuCategory {
  id: string
  name: string
  visible: boolean
  sortOrder: number
}

export type MenuItemStatus = 'available' | 'sold_out' | 'hidden'

export interface MenuItemView {
  id: string
  categoryId: string
  name: string
  tag: string | null
  description: string | null
  photoUrl: string | null
  prepMinutes: number | null
  popular: boolean
  status: MenuItemStatus
  basePrice: Money | null
  variationSetId: string | null
  sideSetId: string | null
  sortOrder: number
}

/** The full body every PATCH to a group or item must send — the backend replaces the whole
 * object, it does not merge a partial patch (confirmed live: PATCHing just `{name}` wiped
 * `color`/`zOrder` back to their zero values). Always reconstruct this from the current view. */
export interface MenuGroupInput {
  branchId: string | null
  name: string
  color: string | null
  zOrder: number
  live: boolean | null
  schedule: string
}

export interface MenuItemInput {
  categoryId: string
  name: string
  tag: string | null
  description: string | null
  photoUrl: string | null
  prepMinutes: number | null
  popular: boolean
  status: MenuItemStatus
  basePriceMinor: number | null
  variationSetId: string | null
  sideSetId: string | null
  sortOrder: number
}

export function groupToInput(g: MenuGroup): MenuGroupInput {
  return {
    branchId: g.branchId,
    name: g.name,
    color: g.color,
    zOrder: g.zOrder,
    live: g.live,
    schedule: g.schedule,
  }
}

export function itemToInput(i: MenuItemView): MenuItemInput {
  return {
    categoryId: i.categoryId,
    name: i.name,
    tag: i.tag,
    description: i.description,
    photoUrl: i.photoUrl,
    prepMinutes: i.prepMinutes,
    popular: i.popular,
    status: i.status,
    basePriceMinor: i.basePrice ? Number(i.basePrice.amount) : null,
    variationSetId: i.variationSetId,
    sideSetId: i.sideSetId,
    sortOrder: i.sortOrder,
  }
}
