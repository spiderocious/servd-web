import { Repeat, Show } from 'meemaw'
import { StatCard } from '@ui/components/stat-card'
import { KitchenShell } from '../layout/kitchen-shell'
import dashboardMock from '../mocks/kitchen-dashboard.json'
import boardMock from '../mocks/kitchen-orders-board.json'

function OrdersByHourChart() {
  const { data, max, nowLabel } = dashboardMock.ordersByHour
  return (
    <div className="flex flex-col gap-2 pt-7">
      <div className="flex gap-3 h-[220px] items-start">
        <div className="w-10 shrink-0 h-full flex flex-col items-end justify-between text-[12px] leading-4 text-[var(--color-text-muted)]">
          <span>{max}</span>
          <span>{Math.round(max * 0.75)}</span>
          <span>{Math.round(max * 0.5)}</span>
          <span>{Math.round(max * 0.25)}</span>
          <span>0</span>
        </div>
        <div className="flex-1 relative h-full flex gap-2 items-end">
          {[0, 0.25, 0.5, 0.75, 1].map((frac) => (
            <div
              key={frac}
              className="absolute left-0 right-0 h-px bg-[var(--color-border-subtle)]"
              style={{ bottom: `${frac * 100}%` }}
            />
          ))}
          <Repeat each={data}>
            {(bucket) => {
              const heightPct = (bucket.value / max) * 100
              return (
                <div key={bucket.hour} className="flex-1 flex flex-col items-center justify-end h-full relative group">
                  <div
                    className="w-full rounded-tl-[6px] rounded-tr-[6px] transition-opacity hover:opacity-80"
                    style={{
                      height: `${heightPct}%`,
                      backgroundColor: bucket.now ? 'var(--color-brand-primary)' : 'var(--color-brand-primary-muted)',
                    }}
                  />
                  <Show when={!!bucket.now}>
                    <div className="absolute bottom-[calc(100%+6px)] right-0 bg-[#1f1d1a] px-[10px] py-[6px] rounded-[8px] whitespace-nowrap pointer-events-none">
                      <span className="text-[12px] font-medium text-white leading-4">{nowLabel}</span>
                    </div>
                  </Show>
                </div>
              )
            }}
          </Repeat>
        </div>
      </div>
      <div className="flex gap-2 pl-[52px]">
        <Repeat each={data}>
          {(bucket) => (
            <span
              key={bucket.hour}
              className={`flex-1 text-center text-[12px] leading-4 ${
                bucket.now ? 'font-semibold text-[var(--color-text-primary)]' : 'text-[var(--color-text-muted)]'
              }`}
            >
              {bucket.hour}
            </span>
          )}
        </Repeat>
      </div>
    </div>
  )
}

export function KitchenDashboardScreen() {
  return (
    <KitchenShell
      active="dashboard"
      restaurantName={boardMock.restaurant.name}
      branchName={boardMock.restaurant.branch}
    >
      <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-5 flex flex-col gap-6">
        <div>
          <h1 className="text-[22px] leading-[30px] font-semibold text-[var(--color-text-primary)]">
            {dashboardMock.heading.title}
          </h1>
          <p className="text-[13px] leading-[18px] text-[var(--color-text-muted)] mt-1">
            {dashboardMock.heading.subtitle}
          </p>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <Repeat each={dashboardMock.kpis}>
            {(kpi) => (
              <StatCard
                key={kpi.label}
                label={kpi.label}
                value={kpi.value}
                delta={kpi.delta}
                deltaDirection={kpi.deltaDirection as 'up' | 'down' | 'neutral'}
              />
            )}
          </Repeat>
        </div>

        <div className="flex flex-col lg:flex-row gap-5 items-start">
          {/* Orders by hour */}
          <div className="w-full lg:flex-1 rounded-[14px] border border-[var(--color-border-subtle)] bg-[var(--color-panel-bg)] p-5">
            <div className="flex items-center justify-between mb-4 flex-wrap gap-2">
              <h2 className="text-[16px] leading-[22px] font-semibold text-[var(--color-text-primary)]">Orders by hour</h2>
              <span className="text-[13px] leading-[18px] text-[var(--color-text-muted)]">{dashboardMock.ordersByHour.peakLabel}</span>
            </div>
            <OrdersByHourChart />
          </div>

          {/* Side column */}
          <div className="w-full lg:w-[360px] shrink-0 flex flex-col gap-5">
            <div className="rounded-[14px] border border-[var(--color-border-subtle)] bg-[var(--color-panel-bg)] p-5">
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-[16px] leading-[22px] font-semibold text-[var(--color-text-primary)]">Slowest dishes</h2>
                <span className="text-[12px] leading-4 text-[var(--color-text-muted)]">{dashboardMock.slowestDishes.targetLabel}</span>
              </div>
              <div className="flex flex-col gap-4">
                <Repeat each={dashboardMock.slowestDishes.dishes}>
                  {(dish) => (
                    <div key={dish.name} className="flex flex-col gap-1.5">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="text-[14px] leading-5 text-[var(--color-text-primary)]">{dish.name}</p>
                          <p className="text-[12px] leading-4 text-[var(--color-text-muted)]">{dish.orders} orders</p>
                        </div>
                        <span className="text-[14px] leading-5 font-medium text-[var(--color-text-primary)] shrink-0">{dish.avgTime}</span>
                      </div>
                      <div className="h-[6px] rounded-pill bg-[var(--color-page-bg)] overflow-hidden">
                        <div
                          className="h-full rounded-pill bg-[var(--color-warning-solid)]"
                          style={{ width: `${dish.pct}%` }}
                        />
                      </div>
                    </div>
                  )}
                </Repeat>
              </div>
            </div>

            <div className="rounded-[14px] border border-[var(--color-border-subtle)] bg-[var(--color-panel-bg)] p-5">
              <h2 className="text-[16px] leading-[22px] font-semibold text-[var(--color-text-primary)] mb-3">Stations right now</h2>
              <div className="flex flex-col gap-3">
                <Repeat each={dashboardMock.stations}>
                  {(station) => (
                    <div key={station.name} className="flex items-center justify-between gap-3">
                      <span className="text-[14px] leading-5 text-[var(--color-text-primary)]">{station.name}</span>
                      <span
                        className={`text-[13px] leading-[18px] font-medium ${
                          station.late ? 'text-[var(--color-negative-fg)]' : 'text-[var(--color-text-muted)]'
                        }`}
                      >
                        {station.status}
                      </span>
                    </div>
                  )}
                </Repeat>
              </div>
            </div>
          </div>
        </div>
      </div>
    </KitchenShell>
  )
}
