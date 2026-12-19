import { useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { Check, CreditCard, Lock } from '@icons'
import { AuthTopBar } from '@ui/components/auth-top-bar'
import { FormField } from '@ui/components/form-field'
import { Input } from '@ui/primitives/input'
import { Button } from '@ui/primitives/button'
import { ROUTES } from '@shared/constants/routes'
import {
  CYCLES,
  CYCLE_ORDER,
  COPY_BY_CODE,
  amountForCycle,
  cyclePeriodLabel,
  type ApiPlan,
  type BillingCycle,
} from '../api/plans'

function formatNaira(amount: number): string {
  return `₦${Math.round(amount).toLocaleString('en-NG')}`
}

/**
 * @figma-screen Onboarding · Checkout (subscription card)
 * @figma-node   2291:297
 * @figma-url    https://www.figma.com/design/dsroCp3uKgv0ksHAbiB2en/Servd?node-id=2291-297
 * @figma-mobile 2291:863
 * @figma-verified 2026-12-18
 * @route /onboarding/checkout
 * @figma-note Maps to the "Start your free month" Card checkout (2291:297). Figma also has
 *   direct-debit (2291:429), bank-transfer (2291:562), card-declined (2291:690) and
 *   free-month-started (2291:829) variants — only the Card layout is built. Diverges: the form is
 *   visibly INERT (fields + pay button disabled) pending backend card tokenization (NOTE-06 / FLAG-02).
 */
export function CheckoutScreen() {
  const navigate = useNavigate()
  const location = useLocation()
  const state = location.state as { plan?: ApiPlan; cycle?: BillingCycle } | null

  // No plan in route state means this screen was reached directly (refresh, back-button into a
  // stale history entry) rather than from a real plan-select-screen selection — send the owner
  // back to pick one for real instead of guessing or showing stale data.
  useEffect(() => {
    if (!state?.plan) navigate(ROUTES.ONBOARDING.PLAN_SELECTION.absPath, { replace: true })
  }, [state?.plan, navigate])

  const plan = state?.plan
  const copy = plan ? COPY_BY_CODE[plan.code] : undefined
  const [cycle, setCycle] = useState<BillingCycle>(state?.cycle ?? 'annually')
  const [cardNumber, setCardNumber] = useState('')
  const [expiry, setExpiry] = useState('')
  const [cvv, setCvv] = useState('')
  const loading = false

  if (!plan) return null

  const amount = amountForCycle(plan, cycle)
  const isAnnual = cycle === 'annually'
  const savings = isAnnual ? amountForCycle(plan, 'monthly') * 12 - amountForCycle(plan, 'annually') : 0

  // Subscription checkout needs real card tokenization from the backend before this can submit
  // anything for real — collecting raw PAN/CVV in-page and sending it ourselves would violate PCI
  // handling standards. Flagged to the backend team (flagged.md FLAG-02) rather than redesigned
  // unilaterally this sprint; the form is left visibly inert in the meantime.
  async function handlePay(e: React.FormEvent) {
    e.preventDefault()
  }

  return (
    <div className="min-h-screen flex flex-col bg-[var(--color-page-bg)]">
      <AuthTopBar loginLabel="Get help" className="sticky top-0 z-10 px-[16px] md:px-[78px]" />

      <main className="flex-1 flex justify-center pt-[48px] pb-[64px] px-[16px]">
        <div className="w-full max-w-[920px] flex flex-col gap-[20px]">
          <div>
            <h1 className="text-[22px] md:text-[26px] leading-[30px] md:leading-[32px] font-medium text-[var(--color-text-primary)] tracking-[-0.5px]">
              Confirm and pay
            </h1>
            <p className="mt-1 text-[14px] leading-5 text-[var(--color-text-muted)]">
              You&apos;re subscribing to the {plan.name}.
            </p>
          </div>

          <div className="flex flex-col md:flex-row gap-[24px] items-start">
          {/* Left: plan recap */}
          <div className="w-full md:max-w-[380px] flex flex-col gap-[20px]">
            <div className="rounded-[14px] border border-[var(--color-border-subtle)] bg-[var(--color-panel-bg)] overflow-hidden">
              <div className="flex flex-col gap-[6px] p-[20px] border-b border-[var(--color-border-subtle)]">
                <p className="text-[16px] leading-6 font-medium text-[var(--color-text-primary)]">{plan.name}</p>
                <p className="text-[13px] leading-[18px] text-[var(--color-text-muted)]">{copy?.tagline}</p>
              </div>
              <div className="flex flex-col gap-[10px] p-[20px]">
                {(copy?.features ?? []).map((f) => (
                  <div key={f} className="flex items-center gap-[8px]">
                    <Check size={16} className="shrink-0 text-[var(--color-positive-fg)]" />
                    <span className="text-[14px] leading-5 text-[var(--color-text-primary)]">{f}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Billing cycle (carried over, editable) */}
            <div className="flex flex-col gap-[8px]">
              <p className="text-[13px] leading-[18px] font-medium text-[var(--color-text-primary)]">Billing cycle</p>
              <div className="flex items-start gap-[4px] p-[3px] rounded-[9px] bg-[var(--color-page-bg)] border border-[var(--color-border-subtle)] w-full">
                {CYCLE_ORDER.map((id) => {
                  const cfg = CYCLES[id]
                  const active = cycle === id
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setCycle(id)}
                      className={[
                        'flex flex-1 items-center justify-center gap-[6px] px-[12px] py-[6px] rounded-[7px] text-[13px] leading-[18px] transition-colors whitespace-nowrap',
                        active
                          ? 'bg-[var(--color-panel-bg)] text-[var(--color-text-primary)] font-medium shadow-[0_1px_3px_rgba(0,0,0,0.06)]'
                          : 'text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)]',
                      ].join(' ')}
                    >
                      {cfg.label}
                      {'badge' in cfg && cfg.badge && (
                        <span className="inline-flex items-start px-[5px] py-[1px] rounded-[5px] bg-[var(--color-positive-bg)] text-[11px] leading-[16px] text-[var(--color-positive-fg)]">
                          {cfg.badge}
                        </span>
                      )}
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Price breakdown */}
            <div className="flex flex-col gap-[10px] rounded-[14px] border border-[var(--color-border-subtle)] bg-[var(--color-panel-bg)] p-[20px]">
              <div className="flex items-center justify-between">
                <span className="text-[14px] leading-5 text-[var(--color-text-muted)]">Subtotal</span>
                <span className="text-[14px] leading-5 text-[var(--color-text-primary)]">{formatNaira(amount)}</span>
              </div>
              {isAnnual && savings > 0 && (
                <div className="flex items-center justify-between">
                  <span className="text-[14px] leading-5 text-[var(--color-positive-fg)]">Annual savings</span>
                  <span className="text-[14px] leading-5 text-[var(--color-positive-fg)]">-{formatNaira(savings)}</span>
                </div>
              )}
              <div className="h-px bg-[var(--color-border-subtle)]" />
              <div className="flex items-center justify-between">
                <span className="text-[15px] leading-5 font-medium text-[var(--color-text-primary)]">Total due today</span>
                <span className="text-[20px] leading-7 font-medium text-[var(--color-text-primary)]">{formatNaira(amount)}</span>
              </div>
              <p className="text-[12px] leading-4 text-[var(--color-text-muted)]">
                Billed per {cyclePeriodLabel(cycle)}. Cancel anytime from Settings.
              </p>
            </div>
          </div>

          {/* Right: payment form */}
          <form onSubmit={handlePay} noValidate className="w-full flex flex-col gap-[16px]">
            <div className="rounded-[14px] border border-[var(--color-border-subtle)] bg-[var(--color-panel-bg)] p-[20px] flex flex-col gap-[16px]">
              <div className="flex items-center gap-[8px]">
                <CreditCard size={18} className="text-[var(--color-text-muted)]" />
                <p className="text-[15px] leading-5 font-medium text-[var(--color-text-primary)]">Card details</p>
              </div>

              <div className="rounded-[10px] bg-[var(--color-warning-bg)] text-[var(--color-warning-fg)] text-[13px] leading-[18px] px-[12px] py-[10px]">
                Card payments aren&apos;t live yet — but your 14-day free trial already started, so
                there&apos;s nothing to pay right now.{' '}
                <button
                  type="button"
                  onClick={() => navigate(ROUTES.ONBOARDING.PLAN_SELECTION.absPath)}
                  className="font-semibold underline"
                >
                  Go back to plans
                </button>{' '}
                — we&apos;ll email you when card checkout is ready.
              </div>

              <FormField label="Card number" htmlFor="card-number">
                <Input
                  id="card-number"
                  inputMode="numeric"
                  placeholder="4242 4242 4242 4242"
                  value={cardNumber}
                  onChange={(e) => setCardNumber(e.target.value)}
                  autoComplete="cc-number"
                  disabled
                />
              </FormField>

              <div className="flex gap-[12px]">
                <FormField label="Expiry" htmlFor="card-expiry" className="flex-1">
                  <Input
                    id="card-expiry"
                    inputMode="numeric"
                    placeholder="MM/YY"
                    value={expiry}
                    onChange={(e) => setExpiry(e.target.value)}
                    autoComplete="cc-exp"
                    disabled
                  />
                </FormField>
                <FormField label="CVV" htmlFor="card-cvv" className="flex-1">
                  <Input
                    id="card-cvv"
                    inputMode="numeric"
                    placeholder="123"
                    value={cvv}
                    onChange={(e) => setCvv(e.target.value)}
                    autoComplete="cc-csc"
                    disabled
                  />
                </FormField>
              </div>

              <Button type="submit" fullWidth loading={loading} disabled>
                {`Pay ${formatNaira(amount)}`}
              </Button>

              <div className="flex items-center justify-center gap-[6px] text-[12px] leading-4 text-[var(--color-text-muted)]">
                <Lock size={12} />
                Payments are encrypted and securely processed
              </div>
            </div>

            <Button
              type="button"
              variant="secondary"
              fullWidth
              onClick={() => navigate(ROUTES.OWNER.DASHBOARD.absPath)}
            >
              Continue to dashboard — your trial is already active
            </Button>
          </form>
          </div>
        </div>
      </main>
    </div>
  )
}
