import { useEffect, useRef, useState } from 'react'
import { Repeat, Show } from 'meemaw'
import { ChevronDown, Check, Download } from '@icons'
import { StatCard } from '@ui/components/stat-card'
import { OwnerShell } from '../layout/owner-shell'
import { useToast } from '@shared/context/toast-context'
import { useAuth } from '@shared/context/auth-context'
import { useNavigate } from 'react-router-dom'
import { ROUTES } from '@shared/constants/routes'
import { apiClient } from '@shared/services/api-client'
import { EP } from '@shared/constants/endpoints'
import { ApiError } from '@shared/types/api-error'
import { resolveError } from '@shared/api/codes'
import { formatMoney } from '@shared/utils/money'
import type { SalesPoint, SummaryView } from '../types/reports'
import type { BusinessView } from '../types/settings'
import type { MenuGroup } from '../types/menu'
import type { OwnerTable } from '../types/tables'
import type { StaffView } from '../types/team'

type ReportRange = 'today' | '7d' | '30d' | '90d' | 'mtd'

const DATE_RANGES: { value: ReportRange; label: string }[] = [
  { value: 'today', label: 'Today' },
  { value: '7d', label: 'Last 7 days' },
  { value: '30d', label: 'Last 30 days' },
  { value: '90d', label: 'Last 90 days' },
  { value: 'mtd', label: 'This month' },
]

function DateRangePicker({ value, onChange }: { value: ReportRange; onChange: (r: ReportRange) => void }) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const label = DATE_RANGES.find((r) => r.value === value)?.label ?? value

  useEffect(() => {
    function onClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', onClick)
    return () => document.removeEventListener('mousedown', onClick)
  }, [])

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex items-center gap-[6px] px-[14px] py-[10px] rounded-pill border border-[var(--color-border-subtle)] text-[14px] font-medium text-[var(--color-text-primary)] hover:bg-[var(--color-page-bg)] transition-colors"
      >
        {label}
        <ChevronDown size={16} className={open ? 'rotate-180 transition-transform' : 'transition-transform'} />
      </button>
      <Show when={open}>
        <div className="absolute top-[calc(100%+6px)] right-0 w-[180px] bg-[var(--color-panel-bg)] border border-[var(--color-border-subtle)] rounded-[12px] shadow-[var(--shadow-2)] z-50 py-[4px] overflow-hidden">
          {DATE_RANGES.map((r) => (
            <button
              key={r.value}
              type="button"
              onClick={() => { onChange(r.value); setOpen(false) }}
              className={`w-full text-left px-[14px] py-[10px] text-[14px] transition-colors ${
                value === r.value
                  ? 'text-[var(--color-brand-primary)] font-medium bg-[var(--color-brand-primary-muted)]'
                  : 'text-[var(--color-text-primary)] hover:bg-[var(--color-page-bg)]'
              }`}
            >
              {r.label}
            </button>
          ))}
        </div>
      </Show>
    </div>
  )
}

// GET /owner/reports/sales is day-level only (SalesPoint[]) — this renders whatever range of days
// it returns, which is as fine-grained a "weekly" chart as the real backend supports (see
// flagged.md FLAG-21: no per-item/per-category breakdown, no prior-period comparison exists).
function SalesChart({ points }: { points: SalesPoint[] }) {
  const max = Math.max(1, ...points.map((p) => Number(p.gross.amount) / 100))
  const today = new Date().toDateString()

  return (
    <div className="flex flex-col gap-[8px]">
      <div className="flex gap-[12px] h-[200px] items-start">
        <div className="w-[64px] shrink-0 h-full flex flex-col items-end justify-between text-[12px] leading-4 text-[var(--color-text-muted)]">
          <span>{formatMoney({ amount: String(Math.round(max)), currency: 'NGN', currencyCode: 'NGN' })}</span>
          <span>{formatMoney({ amount: String(Math.round(max * 0.5)), currency: 'NGN', currencyCode: 'NGN' })}</span>
          <span>0</span>
        </div>
        <div className="flex-1 relative h-full flex gap-[8px] items-end">
          {[0, 0.5, 1].map((frac) => (
            <div
              key={frac}
              className="absolute left-0 right-0 h-px bg-[var(--color-border-subtle)]"
              style={{ bottom: `${frac * 100}%` }}
            />
          ))}
          <Repeat each={points}>
            {(day) => {
              const grossMajor = Number(day.gross.amount) / 100
              const heightPct = (grossMajor / max) * 100
              const isToday = new Date(day.day).toDateString() === today
              return (
                <div className="flex-1 flex flex-col items-center justify-end h-full relative group">
                  <div
                    className="w-full rounded-tl-[6px] rounded-tr-[6px] transition-opacity hover:opacity-80"
                    style={{
                      height: `${heightPct}%`,
                      backgroundColor: isToday ? 'var(--color-brand-primary)' : 'var(--color-brand-primary-muted)',
                    }}
                  />
                  <Show when={isToday}>
                    <div className="absolute bottom-[calc(100%+6px)] left-1/2 -translate-x-1/2 bg-[#1f1d1a] px-[10px] py-[6px] rounded-[8px] whitespace-nowrap pointer-events-none">
                      <span className="text-[12px] font-medium text-white leading-4">
                        Today · {formatMoney(day.gross)}
                      </span>
                    </div>
                  </Show>
                </div>
              )
            }}
          </Repeat>
        </div>
      </div>
      <div className="flex gap-[8px] pl-[76px]">
        <Repeat each={points}>
          {(day) => {
            const isToday = new Date(day.day).toDateString() === today
            return (
              <span
                className={`flex-1 text-center text-[12px] leading-4 ${
                  isToday ? 'font-semibold text-[var(--color-text-primary)]' : 'text-[var(--color-text-muted)]'
                }`}
              >
                {new Date(day.day).toLocaleDateString('en-NG', { day: 'numeric', month: 'short' })}
              </span>
            )
          }}
        </Repeat>
      </div>
    </div>
  )
}

function PromoBanner({ onDismiss }: { onDismiss: () => void }) {
  const navigate = useNavigate()
  return (
    <div
      className="relative rounded-[16px] overflow-hidden flex items-stretch min-h-[128px]"
      style={{ background: 'linear-gradient(100deg, #0d1740 0%, #1a3bad 55%, #2d5be3 100%)' }}
    >
      <div className="flex flex-col justify-center gap-[12px] px-[32px] py-[24px] flex-1 min-w-0 z-10">
        <div className="flex flex-col gap-[6px]">
          <p className="text-[20px] leading-[26px] font-semibold text-white tracking-tight">
            Snap your paper menu. We'll do the rest.
          </p>
          <p className="text-[13px] leading-5 text-white/70">
            AI Snap turns a photo of your menu into dishes, prices and categories in minutes.
          </p>
        </div>
        <div className="flex items-center gap-[12px]">
          <button
            type="button"
            onClick={() => navigate(ROUTES.OWNER.MENU_AI_SNAP.absPath)}
            className="px-[18px] py-[9px] rounded-pill bg-white text-[13px] font-semibold text-[#0d1740] hover:bg-white/90 transition-colors"
          >
            Try AI Snap
          </button>
        </div>
      </div>
      <div className="relative w-[280px] shrink-0 flex items-end justify-end pr-[16px] pb-[0px]">
        <div className="absolute top-[-16px] right-[160px] w-[100px] h-[100px] rounded-full overflow-hidden border-[2px] border-white/20">
          <img src="https://images.unsplash.com/photo-1565299507177-b0ac66763828?w=200&q=80&auto=format&fit=crop" alt="" className="w-full h-full object-cover" />
        </div>
        <div className="absolute top-[8px] right-[72px] w-[120px] h-[120px] rounded-full overflow-hidden border-[2px] border-white/20">
          <img src="https://images.unsplash.com/photo-1512058564366-18510be2db19?w=200&q=80&auto=format&fit=crop" alt="" className="w-full h-full object-cover" />
        </div>
        <div className="absolute top-[0px] right-[-8px] w-[110px] h-[110px] rounded-full overflow-hidden border-[2px] border-white/20">
          <img src="https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=200&q=80&auto=format&fit=crop" alt="" className="w-full h-full object-cover" />
        </div>
      </div>
      <button
        type="button"
        aria-label="Dismiss banner"
        onClick={onDismiss}
        className="absolute top-[12px] right-[12px] w-[24px] h-[24px] flex items-center justify-center rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors z-20"
      >
        <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
          <path d="M1 1l10 10M11 1L1 11" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      </button>
    </div>
  )
}

type SetupStep = {
  id: string
  label: string
  description: string
  done: boolean
  ctaLabel?: string
  route: string
}

/**
 * @figma-screen Owner · Dashboard (home)
 * @figma-node   173:6867
 * @figma-url    https://www.figma.com/design/dsroCp3uKgv0ksHAbiB2en/Servd?node-id=173-6867
 * @figma-mobile 2045:6961
 * @figma-tablet 2045:7080
 * @figma-verified 2026-12-18
 * @route /owner/dashboard
 * @figma-note "Home · Light · With action items" (173:6867); variants: plain 173:7136, promo banner
 *   176:7148, branch-switcher-open 2212:14791, date-range-open 2212:15025. NOTE: sprint-001's seed
 *   mislabeled this node as the plan-select screen — it is the dashboard. Wired real (NOTE-26);
 *   fabricated setup steps / best-seller tiles dropped. Figma section "Servd · Home" (172:6875).
 */
export function OwnerDashboardScreen() {
  const { toast } = useToast()
  const { user } = useAuth()
  const navigate = useNavigate()

  const [range, setRange] = useState<ReportRange>('7d')
  const [loading, setLoading] = useState(true)
  const [business, setBusiness] = useState<BusinessView | null>(null)
  const [summary, setSummary] = useState<SummaryView | null>(null)
  const [sales, setSales] = useState<SalesPoint[]>([])
  const [hasMenu, setHasMenu] = useState(false)
  const [hasTables, setHasTables] = useState(false)
  const [hasStaff, setHasStaff] = useState(false)
  const [showBanner, setShowBanner] = useState(true)

  useEffect(() => {
    (async () => {
      setLoading(true)
      try {
        const [biz, s, d, groups, tables, staff] = await Promise.all([
          apiClient.get<BusinessView>(EP.OWNER_BUSINESS_PROFILE),
          apiClient.get<SummaryView>(`${EP.OWNER_REPORTS_SUMMARY}?range=${range}`),
          apiClient.get<SalesPoint[]>(`${EP.OWNER_REPORTS_SALES}?range=${range}`),
          apiClient.get<MenuGroup[]>(EP.OWNER_MENU_GROUPS),
          apiClient.get<OwnerTable[]>(EP.OWNER_TABLES),
          apiClient.get<StaffView[]>(EP.OWNER_STAFF),
        ])
        setBusiness(biz)
        setSummary(s)
        setSales(d ?? [])
        setHasMenu((groups ?? []).length > 0)
        setHasTables((tables ?? []).length > 0)
        setHasStaff((staff ?? []).length > 0)
      } catch (err) {
        toast(err instanceof ApiError ? resolveError(err).message : 'Could not load your dashboard.', 'error')
      } finally {
        setLoading(false)
      }
    })()
  }, [range, toast])

  function handleDownloadReport() {
    navigate(ROUTES.OWNER.REPORTS.absPath)
  }

  // Real, derivable setup steps only. The old mock's "Add your logo" step has no backend
  // equivalent (BusinessView has no logo field — see notice.md). "Invite your team" used to be
  // dropped here as blocked on GAP-ID-01 (flagged.md FLAG-01) — that gap is resolved (staff invite
  // is live, see servd-backend-auth-token-model), so it's back as a real derivable step.
  const setupSteps: SetupStep[] = [
    {
      id: 'menu',
      label: 'Create your first menu',
      description: 'Add items by hand or snap a photo with AI Snap.',
      done: hasMenu,
      ctaLabel: 'Create',
      route: ROUTES.OWNER.MENU_ADD.absPath,
    },
    {
      id: 'tables',
      label: 'Add your tables',
      description: 'Each table gets its own QR code.',
      done: hasTables,
      ctaLabel: 'Add tables',
      route: ROUTES.OWNER.TABLES.absPath,
    },
    {
      id: 'staff',
      label: 'Invite your team',
      description: 'Add Kitchen and Waiter staff so they can log in on their own devices.',
      done: hasStaff,
      ctaLabel: 'Invite',
      route: ROUTES.OWNER.SETTINGS_STAFF_INVITE.absPath,
    },
  ]
  const doneCount = setupSteps.filter((s) => s.done).length

  return (
    <OwnerShell pageTitle="Home">
      <div className="flex flex-col gap-[32px] pb-[64px] pt-[40px] px-[48px] max-w-[1200px] mx-auto w-full">
        <div className="flex items-center gap-[12px] flex-wrap">
          <h1 className="flex-1 text-[40px] leading-[48px] font-medium text-[var(--color-text-primary)] tracking-[-1px]">
            Welcome back{user?.name ? `, ${user.name}` : ''}
          </h1>
          <DateRangePicker value={range} onChange={setRange} />
          <button
            type="button"
            onClick={handleDownloadReport}
            className="flex items-center gap-[8px] px-[16px] py-[10px] rounded-pill bg-[var(--color-brand-primary)] text-[14px] font-medium text-white hover:opacity-90 transition-opacity"
          >
            <Download size={15} />
            View full report
          </button>
        </div>

        <Show when={showBanner}>
          <PromoBanner onDismiss={() => setShowBanner(false)} />
        </Show>

        <Show when={doneCount < setupSteps.length}>
          <div className="border border-[var(--color-border-subtle)] rounded-[12px] p-[24px] flex flex-col gap-[20px] bg-[var(--color-panel-bg)]">
            <div className="flex items-center gap-[16px]">
              <div className="flex-1 flex flex-col gap-[4px]">
                <p className="text-[16px] leading-6 font-medium text-[var(--color-text-primary)]">
                  Finish setting up {business?.name ?? 'your restaurant'}
                </p>
                <p className="text-[13px] leading-[18px] text-[var(--color-text-muted)]">
                  Complete these steps so guests can scan, order and pay from their tables.
                </p>
              </div>
              <div className="flex items-center gap-[10px] shrink-0">
                <span className="text-[13px] text-[var(--color-text-muted)]">
                  {doneCount} of {setupSteps.length} done
                </span>
                <div className="w-[120px] h-[6px] bg-[var(--color-border-subtle)] rounded-pill overflow-hidden">
                  <div
                    className="h-full bg-[var(--color-brand-primary)] rounded-pill transition-all"
                    style={{ width: `${(doneCount / setupSteps.length) * 100}%` }}
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-[12px]">
              <Repeat each={setupSteps}>
                {(step) => (
                  <div className="flex items-center gap-[14px] px-[16px] py-[14px] rounded-[10px] bg-[var(--color-page-bg)]">
                    <div className="w-[36px] h-[36px] rounded-[8px] bg-[var(--color-brand-primary-muted)] flex items-center justify-center shrink-0">
                      {step.done ? (
                        <Check size={18} className="text-[var(--color-brand-primary)]" />
                      ) : (
                        <span className="text-[16px]">✦</span>
                      )}
                    </div>
                    <div className={`flex-1 flex flex-col gap-[2px] min-w-0 ${step.done ? 'opacity-60' : ''}`}>
                      <p className={`text-[14px] leading-5 font-medium truncate ${step.done ? 'line-through text-[var(--color-text-muted)]' : 'text-[var(--color-text-primary)]'}`}>
                        {step.label}
                      </p>
                      <p className="text-[12px] leading-[18px] text-[var(--color-text-muted)] truncate">
                        {step.description}
                      </p>
                    </div>
                    {step.done ? (
                      <span className="shrink-0 px-[10px] py-[4px] rounded-pill bg-[var(--color-positive-bg)] text-[12px] text-[var(--color-positive-fg)]">
                        Done
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => navigate(step.route)}
                        className="shrink-0 px-[12px] py-[7px] rounded-pill bg-[var(--color-brand-primary)] text-[13px] font-medium text-white hover:opacity-90 transition-opacity"
                      >
                        {step.ctaLabel}
                      </button>
                    )}
                  </div>
                )}
              </Repeat>
            </div>
          </div>
        </Show>

        <Show when={loading}>
          <p className="text-[14px] leading-5 text-[var(--color-text-muted)]">Loading your dashboard…</p>
        </Show>

        <Show when={!loading && !!summary}>
          <div className="flex gap-[16px]">
            <StatCard label="Gross sales" value={summary ? formatMoney(summary.gross) : '—'} className="flex-1" />
            <StatCard label="Orders" value={summary ? String(summary.orders) : '—'} className="flex-1" />
            <StatCard label="Paid orders" value={summary ? String(summary.paidOrders) : '—'} className="flex-1" />
          </div>

          <div className="flex flex-col gap-[16px] border border-[var(--color-border-subtle)] rounded-[12px] p-[24px] bg-[var(--color-panel-bg)]">
            <div className="flex items-center">
              <span className="flex-1 text-[15px] font-medium text-[var(--color-text-primary)]">
                Gross sales by day
              </span>
            </div>
            <Show when={sales.length > 0} fallback={
              <p className="text-[13px] text-[var(--color-text-muted)] py-[24px] text-center">
                No sales in this period yet.
              </p>
            }>
              <SalesChart points={sales} />
            </Show>
          </div>
        </Show>
      </div>
    </OwnerShell>
  )
}
