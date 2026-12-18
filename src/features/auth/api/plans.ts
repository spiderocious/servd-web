import planMock from '../mocks/plan-select.json'
import { parseMoneyAmount, type Money } from '@shared/utils/money'

// GET /plans's `prices[cycle]` is a real Money object per cycle (flagged.md FLAG-08, resolved
// round 2) — {amount, currency, currencyCode}, same shape as every other money value in the API.
// `data[].currency` still exists at the top level and matches each price's currency.
export interface ApiPlan {
  id: string
  code: string
  name: string
  currency: string
  prices: { annual: Money; monthly: Money; quarterly: Money }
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

function moneyForCycle(plan: ApiPlan, cycle: BillingCycle): Money {
  if (cycle === 'annually') return plan.prices.annual
  if (cycle === 'monthly') return plan.prices.monthly
  return plan.prices.quarterly
}

export function priceForCycle(plan: ApiPlan, cycle: BillingCycle): { price: string; period: string } {
  const money = moneyForCycle(plan, cycle)
  const period = cycle === 'annually' ? '/ year' : cycle === 'monthly' ? '/ month' : '/ quarter'
  return { price: formatMinorUnits(Number(parseMoneyAmount(money.amount)), money.currencyCode), period }
}

export function amountForCycle(plan: ApiPlan, cycle: BillingCycle): number {
  return Number(parseMoneyAmount(moneyForCycle(plan, cycle).amount)) / 100
}

export function cyclePeriodLabel(cycle: BillingCycle): string {
  if (cycle === 'monthly') return 'month'
  if (cycle === 'quarterly') return 'quarter'
  return 'year'
}
