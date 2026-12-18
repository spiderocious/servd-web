import type { Money } from '@shared/utils/money'

export type BillingCycle = 'monthly' | 'quarterly' | 'annual'

export type SubscriptionStatus = 'trialing' | 'active' | 'past_due' | 'paused' | 'cancelled'

/** `prices[cycle]` is a real Money object per cycle (flagged.md FLAG-08, resolved round 2) —
 * {amount, currency, currencyCode}, same shape as every other money value in the API. `limits`
 * stays bare counts (not money). See `src/features/auth/api/plans.ts` for the same shape already
 * handled correctly on the sign-up plan picker. */
export interface PlanView {
  id: string
  code: string
  name: string
  currency: string
  prices: Record<BillingCycle, Money>
  limits: Record<string, number>
  features: Record<string, boolean>
}

export interface BillingView {
  subscriptionId: string
  status: SubscriptionStatus
  cycle: BillingCycle
  plan: PlanView
  price: Money
  provider: string
  hasCard: boolean
  trialEndsAt: string | null
  currentPeriodEnd: string | null
  pausedUntil: string | null
  cancelAtPeriodEnd: boolean
  failedCharges: number
}

/** FLAG-02: `POST /owner/billing/card/initiate` — where to send the owner to add a card. Launch
 * `hostedUrl`; the raw card is entered on the provider's own page, so the PAN/CVV never touch this
 * app. `authRef` is populated only when the provider tokenizes synchronously (the dev mock does,
 * so the flow can be exercised end-to-end locally) — for a real PSP it arrives later via webhook
 * and this is empty, so there's nothing more for the frontend to do after launching `hostedUrl`. */
export interface CardSetupView {
  hostedUrl: string
  reference: string
  authRef?: string
}

export interface InvoiceView {
  id: string
  amount: Money
  status: string
  periodStart: string
  periodEnd: string
  pdfRef: string | null
  createdAt: string
}
