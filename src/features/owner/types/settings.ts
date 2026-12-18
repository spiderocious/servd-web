import type { Money } from "@shared/utils/money";

/** Real business-profile fields only — confirmed against business.types.go's ProfileInput/
 * BusinessView: no legalName/email/phone/address/cac/tin/logo exist on this resource (address/
 * state/lga live on the branch, not the business). See notice.md for how profile-tab.tsx was
 * adapted to this narrower real shape. */
export interface BusinessView {
  id: string
  name: string
  slug: string
  type: string | null
  status: string
  timezone: string
  currency: string
  createdAt: string
}

export interface ProfileInput {
  name: string
  type: string | null
  timezone: string
}

export interface BranchView {
  id: string
  businessId: string
  name: string
  address: string | null
  state: string | null
  lga: string | null
  isDefault: boolean
  status: string
  createdAt: string
}

/** An opaque jsonb blob the owner app owns the shape of (per business.service.go's own comment) —
 * this app's Preferences tab defines and round-trips whatever shape it wants here. */
export interface SettingsView {
  businessId: string
  settings: Record<string, unknown>
  updatedAt: string
}

export type TaxCalc = 'percent' | 'fixed'
export type TaxChargeType = 'on_top' | 'included'
export type TaxAppliesTo = 'all' | 'dine_in' | 'counter' | 'drinks'

export interface TaxRuleView {
  id: string
  branchId: string | null
  name: string
  rateBps: number
  fixedMinor: number
  calc: TaxCalc
  type: TaxChargeType
  appliesTo: TaxAppliesTo
  active: boolean
  regNumber: string | null
  showOnReceipt: boolean
  version: number
}

export interface TaxRuleInput {
  branchId?: string | null
  name: string
  rateBps: number
  fixedMinor: number
  calc: TaxCalc
  type: TaxChargeType
  appliesTo: TaxAppliesTo
  active: boolean
  regNumber?: string | null
  showOnReceipt: boolean
}

export interface TaxPreviewInput {
  subtotalMinor: number
  orderType: 'dine_in' | 'counter'
}

export interface TaxLine {
  ruleId: string
  name: string
  type: TaxChargeType
  amount: Money
  showOnReceipt: boolean
}

export interface TaxComputation {
  subtotal: Money
  lines: TaxLine[]
  taxTotal: Money
  total: Money
}
