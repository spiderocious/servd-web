import { describe, expect, it } from 'vitest'
import { groupToInput, itemToInput } from './menu'
import type { MenuGroup, MenuItemView } from './menu'

const group: MenuGroup = {
  id: 'g1',
  branchId: 'branch-1',
  name: 'Lunch menu',
  color: '#ff0000',
  zOrder: 3,
  live: true,
  schedule: '[]',
  createdAt: '2026-01-01T00:00:00Z',
}

const item: MenuItemView = {
  id: 'i1',
  categoryId: 'cat-1',
  name: 'Jollof Rice',
  tag: 'spicy',
  description: 'Smoky party jollof',
  photoUrl: 'https://example.com/photo.jpg',
  prepMinutes: 15,
  popular: true,
  status: 'available',
  basePrice: { amount: 450000, currency: 'NGN', currencyCode: 'NGN' },
  variationSetId: null,
  sideSetId: null,
  sortOrder: 2,
}

describe('groupToInput', () => {
  it('carries every field the backend requires on a full-object PATCH', () => {
    expect(groupToInput(group)).toEqual({
      branchId: 'branch-1',
      name: 'Lunch menu',
      color: '#ff0000',
      zOrder: 3,
      live: true,
      schedule: '[]',
    })
  })

  it('preserves null branchId/color rather than coercing them away', () => {
    const noBranch: MenuGroup = { ...group, branchId: null, color: null }
    const input = groupToInput(noBranch)
    expect(input.branchId).toBeNull()
    expect(input.color).toBeNull()
  })
})

describe('itemToInput', () => {
  it('carries every field the backend requires on a full-object PATCH', () => {
    expect(itemToInput(item)).toEqual({
      categoryId: 'cat-1',
      name: 'Jollof Rice',
      tag: 'spicy',
      description: 'Smoky party jollof',
      photoUrl: 'https://example.com/photo.jpg',
      prepMinutes: 15,
      popular: true,
      status: 'available',
      basePriceMinor: 450000,
      variationSetId: null,
      sideSetId: null,
      sortOrder: 2,
    })
  })

  it('converts a null basePrice to a null basePriceMinor rather than 0', () => {
    const noPrice: MenuItemView = { ...item, basePrice: null, variationSetId: 'vs-1' }
    expect(itemToInput(noPrice).basePriceMinor).toBeNull()
  })

  it('reads a string Money amount the same as a numeric one', () => {
    const stringAmount: MenuItemView = {
      ...item,
      basePrice: { amount: '450000', currency: 'NGN', currencyCode: 'NGN' },
    }
    expect(itemToInput(stringAmount).basePriceMinor).toBe(450000)
  })
})
