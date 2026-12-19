import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Repeat } from 'meemaw'
import { CheckCircle2 } from '@icons'
import { AuthTopBar } from '@ui/components/auth-top-bar'
import { PlanCard } from '@ui/components/plan-card'
import { ComparePlansTable } from '@ui/components/compare-plans-table'
import { ROUTES } from '@shared/constants/routes'
import { apiClient } from '@shared/services/api-client'
import { EP } from '@shared/constants/endpoints'
import {
  CYCLES,
  CYCLE_ORDER,
  COPY_BY_CODE,
  COMPARE_ROWS,
  priceForCycle,
  type ApiPlan,
  type BillingCycle,
} from '../api/plans'

/**
 * @figma-screen Onboarding · Choose a plan
 * @figma-node   2132:30311
 * @figma-url    https://www.figma.com/design/dsroCp3uKgv0ksHAbiB2en/Servd?node-id=2132-30311
 * @figma-mobile 2137:442
 * @figma-verified 2026-12-18
 * @route /onboarding/plan
 * @figma-note Node CORRECTED vs sprint-001 seed, which pointed at 2132:30786 — that node is
 *   actually the Owner Dashboard. Verified: 2132:30311 is the Monthly/Quarterly/Annually plan
 *   picker + compare-plans table. Figma frame mislabeled "Onboarding: Self Serve - Sign in".
 */
export function PlanSelectScreen() {
  const navigate = useNavigate()
  const [cycle, setCycle] = useState<BillingCycle>('annually')
  const [selected, setSelected] = useState<string | null>(null)
  const [plans, setPlans] = useState<ApiPlan[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)

  useEffect(() => {
    apiClient
      .get<ApiPlan[]>(EP.PLANS, { skipAuth: true })
      .then(setPlans)
      .catch(() => {
        setPlans([])
        setError(true)
      })
      .finally(() => setLoading(false))
  }, [])

  function handleSelect(planId: string) {
    setSelected(planId)
    const plan = plans.find((p) => p.id === planId)
    setTimeout(() => {
      navigate(ROUTES.ONBOARDING.CHECKOUT.absPath, { state: { plan, cycle } })
    }, 250)
  }

  return (
    <div className="min-h-screen flex flex-col bg-[var(--color-panel-bg)]">
      <AuthTopBar
        loginLabel="Get help"
        onLoginOrSignup={() => window.open('mailto:support@servd.ng')}
        className="sticky top-0 z-10 px-[16px] md:px-[78px]"
      />

      <main className="flex-1 flex flex-col items-center pt-[48px] pb-[64px] px-[16px]">
        <div className="w-full max-w-[1080px] flex flex-col items-center gap-[28px]">
          {/* Title */}
          <div className="flex flex-col items-center gap-[8px] text-center">
            <span className="inline-flex items-center gap-[6px] px-[12px] py-[5px] rounded-pill bg-[var(--color-positive-bg)] text-[13px] leading-[18px] font-medium text-[var(--color-positive-fg)]">
              <CheckCircle2 size={14} />
              Account created
            </span>
            <h1 className="text-[26px] md:text-[34px] leading-[32px] md:leading-[42px] font-medium text-[var(--color-text-primary)] tracking-[-0.6px] md:tracking-[-0.85px]">
              Choose the right plan for your restaurant
            </h1>
            <p className="text-[13px] leading-[18px] text-[var(--color-text-muted)] tracking-[-0.026px] max-w-[480px]">
              Compare plans and pick what fits. You only pay the difference for the rest of this year.
            </p>
          </div>

          {/* Billing cycle toggle */}
          <div className="flex items-start gap-[4px] p-[3px] rounded-[9px] bg-[var(--color-page-bg)] w-full max-w-[420px]">
            {CYCLE_ORDER.map((id) => {
              const cfg = CYCLES[id]
              const active = cycle === id
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setCycle(id)}
                  className={[
                    'flex flex-1 items-center justify-center gap-[8px] px-[12px] py-[6px] rounded-[7px] text-[14px] leading-5 tracking-[-0.056px] transition-colors whitespace-nowrap',
                    active
                      ? 'bg-[var(--color-panel-bg)] text-[var(--color-text-primary)] shadow-[0_1px_3px_rgba(0,0,0,0.06)]'
                      : 'text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)]',
                  ].join(' ')}
                >
                  {cfg.label}
                  {'badge' in cfg && cfg.badge && (
                    <span className="inline-flex items-start px-[6px] py-[2px] rounded-[5px] bg-[var(--color-positive-bg)] text-[13px] leading-[18px] text-[var(--color-positive-fg)] tracking-[-0.026px]">
                      {cfg.badge}
                    </span>
                  )}
                </button>
              )
            })}
          </div>

          {/* Plan cards */}
          {error && (
            <p className="text-[13px] leading-[18px] text-[var(--color-negative-fg)]">
              Couldn&apos;t load plans right now. You can still use Servd — your 14-day trial is
              already active — or{' '}
              <button type="button" onClick={() => window.location.reload()} className="font-semibold underline">
                try again
              </button>
              .
            </p>
          )}
          <div className="flex flex-col md:flex-row gap-[16px] w-full items-stretch">
            {loading && (
              <p className="text-[14px] leading-5 text-[var(--color-text-muted)]">Loading plans…</p>
            )}
            <Repeat each={plans}>
              {(plan) => {
                const { price, period } = priceForCycle(plan, cycle)
                const copy = COPY_BY_CODE[plan.code]
                return (
                  <PlanCard
                    key={plan.id}
                    name={plan.name}
                    price={price}
                    period={period}
                    tagline={copy?.tagline ?? ''}
                    features={copy?.features ?? []}
                    highlighted={copy?.highlighted === true}
                    selected={selected === plan.id}
                    onSelect={() => handleSelect(plan.id)}
                  />
                )
              }}
            </Repeat>
          </div>

          <button
            type="button"
            onClick={() => navigate(ROUTES.OWNER.DASHBOARD.absPath)}
            className="text-[13px] leading-[18px] font-medium text-[var(--color-brand-primary)] hover:underline"
          >
            Skip for now — continue to dashboard with my 14-day trial
          </button>

          {/* Compare plans */}
          <h2 className="text-[26px] md:text-[34px] leading-[32px] md:leading-[42px] font-medium text-[var(--color-text-primary)] tracking-[-0.6px] md:tracking-[-0.85px] mt-[4px]">
            Compare plans
          </h2>
          <ComparePlansTable rows={COMPARE_ROWS} />
        </div>
      </main>
    </div>
  )
}
