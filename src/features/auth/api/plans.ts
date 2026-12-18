import planMock from '../mocks/plan-select.json'

// GET /plans does NOT return a Money object per price (see shared/utils/money.ts and
// flagged.md FLAG-08) — it's bare minor-unit integers per cycle, with one currency for the whole
// plan. Handled here with bespoke parsing rather than the shared money utilities.
export interface ApiPlan {
  id: string
  code: string
  name: string
  currency: string
  prices: { annual: number; monthly: number; quarterly: number }
}

export type BillingCycle = keyof typeof planMock.cycles

export const CYCLE_ORDER: BillingCycle[] = ['monthly', 'quarterly', 'annually']
export const CYCLES = planMock.cycles

// Marketing copy (tagline, feature bullets, compare-table rows) isn't API data — the backend only
// returns raw entitlement flags/limits, not curated page copy — so it stays as static content here,
// keyed by the plan `code`, which matches 1:1 with the real plan codes (starter/pro/business).
export const COPY_BY_CODE: Record<string, { tagline: string; tag?: string; highlighted?: boolean; features: string[] }> =
  Object.fromEntries(planMock.plans.map((p) => [p.id, p]))

export const COMPARE_ROWS = planMock.compareRows

export function formatMinorUnits(minor: number, currency: string): string {
  const symbol = currency === 'NGN' ? '₦' : currency
  return `${symbol}${Math.round(minor / 100).toLocaleString('en-NG')}`
}

export function priceForCycle(plan: ApiPlan, cycle: BillingCycle): { price: string; period: string } {
  if (cycle === 'annually') return { price: formatMinorUnits(plan.prices.annual, plan.currency), period: '/ year' }
  if (cycle === 'monthly') return { price: formatMinorUnits(plan.prices.monthly, plan.currency), period: '/ month' }
  return { price: formatMinorUnits(plan.prices.quarterly, plan.currency), period: '/ quarter' }
}

export function amountForCycle(plan: ApiPlan, cycle: BillingCycle): number {
  if (cycle === 'annually') return plan.prices.annual / 100
  if (cycle === 'monthly') return plan.prices.monthly / 100
  return plan.prices.quarterly / 100
}

export function cyclePeriodLabel(cycle: BillingCycle): string {
  if (cycle === 'monthly') return 'month'
  if (cycle === 'quarterly') return 'quarter'
  return 'year'
}
