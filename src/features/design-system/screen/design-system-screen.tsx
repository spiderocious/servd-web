import { useState } from 'react'
import { Button } from '@ui/primitives/button'
import { Input } from '@ui/primitives/input'
import { Textarea } from '@ui/primitives/textarea'
import { Checkbox } from '@ui/primitives/checkbox'
import { Switch } from '@ui/primitives/switch'
import { Select } from '@ui/primitives/select'
import { Badge } from '@ui/components/badge'
import { Spinner } from '@ui/components/spinner'
import { Skeleton } from '@ui/components/skeleton'
import { Toast } from '@ui/components/toast'
import { StatCard } from '@ui/components/stat-card'
import { CallCard } from '@ui/components/call-card'
import { KitchenTicket } from '@ui/components/kitchen-ticket'
import { OrderCard } from '@ui/components/order-card'
import { NavItem } from '@ui/components/nav-item'
import { FormField } from '@ui/components/form-field'
import { OtpInput } from '@ui/components/otp-input'
import { WaiterTabBar } from '@ui/components/waiter-tab-bar'
import { Banner } from '@ui/components/banner'
import { ListRow } from '@ui/components/list-row'
import { FilterButton } from '@ui/components/filter-button'
import { CategoryPill, CategoryPillRow } from '@ui/components/category-pill'
import { AuthTopBar } from '@ui/components/auth-top-bar'
import { LoginMethodToggle } from '@ui/components/login-method-toggle'
import { BillingCycleToggle } from '@ui/components/billing-cycle-toggle'
import { ResendTimer } from '@ui/components/resend-timer'
import { PlanCard } from '@ui/components/plan-card'
import { BestSellerCard } from '@ui/components/best-seller-card'
import { ItemCardPopular } from '@ui/components/item-card-popular'
import { ItemCardGrid } from '@ui/components/item-card-grid'
import { CartBar } from '@ui/components/cart-bar'
import { WelcomeSheet } from '@ui/components/welcome-sheet'
import { ItemDetailSheet } from '@ui/components/item-detail-sheet'
import { WaiterCallModal } from '@ui/components/waiter-call-modal'
import { WaiterStatusStep } from '@ui/components/waiter-status-step'
import { AppearanceOption } from '@ui/components/appearance-option'
import { CallWaiterButton } from '@ui/components/call-waiter-button'
import { Modal } from '@ui/components/modal'
import { Drawer } from '@ui/components/drawer'
import {
  Home,
  LayoutDashboard,
  ClipboardList,
  Bell,
  User,
  Sun,
  Moon,
} from '@icons'
import type { ReactNode } from 'react'

function Section({ title, children }: Readonly<{ title: string; children: ReactNode }>) {
  return (
    <section className="flex flex-col gap-4">
      <h2 className="text-[18px] leading-6 font-semibold text-[var(--color-text-primary)] border-b border-[var(--color-border-subtle)] pb-3">
        {title}
      </h2>
      <div className="flex flex-wrap gap-3 items-start">
        {children}
      </div>
    </section>
  )
}

/**
 * @figma-screen Design system preview (component + token showcase)
 * @figma-node   2144:601
 * @figma-url    https://www.figma.com/design/dsroCp3uKgv0ksHAbiB2en/Servd?node-id=2144-601
 * @figma-status showcase
 * @figma-verified 2026-12-18
 * @route /design-system
 * @figma-note Not a product screen — an internal showcase of every primitive/component. Its design
 *   origin is the Figma "Handoff" page: "03 · Components" (2144:601) and "02 · Tokens" (2144:2), not a
 *   single product frame. Listed as a showcase (not a gap) in screen-map.md.
 */
export function DesignSystemScreen() {
  const [otpValue, setOtpValue] = useState('')
  const [checked, setChecked] = useState(false)
  const [toggled, setToggled] = useState(false)
  const [activeTab, setActiveTab] = useState('calls')
  const [activeCategory, setActiveCategory] = useState('Popular')
  const [loginMethod, setLoginMethod] = useState<'email' | 'phone'>('email')
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'quarterly' | 'annually'>('annually')
  const [filterState, setFilterState] = useState<'default' | 'open' | 'applied'>('default')
  const [itemQty, setItemQty] = useState(2)
  const [modalOpen, setModalOpen] = useState(false)
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [appearanceSelected, setAppearanceSelected] = useState('light')

  const tabs = [
    { id: 'calls',  label: 'Calls',  icon: <Bell size={22} />,            badge: 3 },
    { id: 'orders', label: 'Orders', icon: <ClipboardList size={22} />,   badge: 0 },
    { id: 'tables', label: 'Tables', icon: <LayoutDashboard size={22} />, badge: 0 },
    { id: 'me',     label: 'Me',     icon: <User size={22} />,             badge: 0 },
  ]

  return (
    <div className="min-h-dvh bg-[var(--color-page-bg)]">
      {/* Header */}
      <header className="sticky top-0 z-10 bg-[var(--color-panel-bg)] border-b border-[var(--color-border-subtle)] px-6 py-4">
        <h1 className="text-[22px] leading-7 font-semibold text-[var(--color-text-primary)]">
          Servd — Design System
        </h1>
        <p className="text-[14px] leading-5 text-[var(--color-text-muted)] mt-0.5">
          All tokens, primitives and components
        </p>
      </header>

      <main className="max-w-5xl mx-auto px-6 py-10 flex flex-col gap-10">

        {/* Colour tokens */}
        <Section title="Colour tokens">
          {[
            ['brand-primary',    '#1e3a8a'],
            ['page-bg',          '#f5f5f4'],
            ['panel-bg',         '#ffffff'],
            ['text-primary',     '#1f1d1a'],
            ['text-muted',       '#86847f'],
            ['border-subtle',    '#e1e0dc'],
            ['positive-fg',      '#157f3d'],
            ['warning-fg',       '#b54708'],
            ['negative-fg',      '#c4282d'],
          ].map(([name, hex]) => (
            <div key={name} className="flex items-center gap-2">
              <div
                className="w-8 h-8 rounded-lg border border-[var(--color-border-subtle)]"
                style={{ background: hex }}
                aria-hidden="true"
              />
              <span className="text-[12px] leading-4 text-[var(--color-text-muted)] font-mono">{name}</span>
            </div>
          ))}
        </Section>

        {/* Buttons */}
        <Section title="Button">
          <Button variant="primary">Primary</Button>
          <Button variant="secondary">Secondary</Button>
          <Button variant="danger">Danger</Button>
          <Button variant="ghost">Ghost</Button>
          <Button variant="primary" size="sm">Primary sm</Button>
          <Button variant="secondary" size="sm">Secondary sm</Button>
          <Button variant="primary" loading>Loading</Button>
          <Button variant="primary" disabled>Disabled</Button>
          <Button variant="primary" fullWidth className="max-w-xs">Full width</Button>
        </Section>

        {/* Form primitives */}
        <Section title="Form primitives">
          <div className="w-full max-w-sm flex flex-col gap-4">
            <FormField label="Email address" htmlFor="demo-email">
              <Input id="demo-email" type="email" placeholder="admin@restaurant.ng" />
            </FormField>
            <FormField label="Notes" htmlFor="demo-notes">
              <Textarea id="demo-notes" placeholder="Any dietary requirements?" rows={3} />
            </FormField>
            <FormField label="Restaurant type" htmlFor="demo-type">
              <Select id="demo-type" placeholder="Select type">
                <option value="quick-service">Quick service</option>
                <option value="fine-dining">Fine dining</option>
                <option value="casual">Casual dining</option>
              </Select>
            </FormField>
            <FormField label="Email (error state)" htmlFor="demo-err" error="Invalid email address">
              <Input id="demo-err" type="email" defaultValue="bad-email" error="Invalid email address" />
            </FormField>
            <Checkbox
              id="demo-cb"
              label="Send it on WhatsApp instead of SMS"
              checked={checked}
              onChange={(e) => setChecked(e.target.checked)}
            />
            <Switch
              id="demo-sw"
              label="Enable notifications"
              checked={toggled}
              onCheckedChange={setToggled}
            />
          </div>
        </Section>

        {/* OTP input */}
        <Section title="OTP input">
          <div className="flex flex-col gap-3">
            <OtpInput value={otpValue} onChange={setOtpValue} />
            <span className="text-[13px] text-[var(--color-text-muted)]">Value: &ldquo;{otpValue}&rdquo;</span>
          </div>
        </Section>

        {/* Badges */}
        <Section title="Badge">
          <Badge variant="default">Default</Badge>
          <Badge variant="positive">Paid</Badge>
          <Badge variant="warning">Preparing</Badge>
          <Badge variant="negative">Over time</Badge>
          <Badge variant="info">New order</Badge>
          <Badge variant="brand">Servd</Badge>
          <Badge variant="positive" size="sm">Small</Badge>
        </Section>

        {/* Banner */}
        <Section title="Banner">
          <div className="w-full flex flex-col gap-2">
            <Banner type="info" message="Your card ending 4417 expires on 31 Dec 2026." linkLabel="Update card" />
            <Banner type="positive" message="Your card ending 4417 expires on 31 Dec 2026." linkLabel="Update card" />
            <Banner type="warning" message="Your card ending 4417 expires on 31 Dec 2026." linkLabel="Update card" />
            <Banner type="negative" message="Your card ending 4417 expires on 31 Dec 2026." linkLabel="Update card" />
          </div>
        </Section>

        {/* Feedback */}
        <Section title="Feedback">
          <Spinner size="sm" />
          <Spinner size="md" />
          <Spinner size="lg" />
          <div className="flex flex-col gap-2 w-full">
            <Skeleton height={20} width={200} />
            <Skeleton height={14} width={120} />
            <Skeleton height={40} rounded="md" />
          </div>
          <Toast type="success" message="Changes saved" action={{ label: 'Undo', onClick: () => undefined }} onDismiss={() => undefined} />
          <Toast type="error" message="Changes saved" action={{ label: 'Undo', onClick: () => undefined }} onDismiss={() => undefined} />
          <Toast type="info" message="Changes saved" action={{ label: 'Undo', onClick: () => undefined }} onDismiss={() => undefined} />
        </Section>

        {/* Filter button */}
        <Section title="Filter button">
          <FilterButton state="default" onClick={() => setFilterState('open')} />
          <FilterButton state="open" />
          <FilterButton state="applied" count={3} />
          <span className="text-[13px] text-[var(--color-text-muted)]">State: {filterState}</span>
        </Section>

        {/* Category pills */}
        <Section title="Category pill">
          <div className="w-full">
            <CategoryPillRow
              categories={['Popular', 'Peppersoup', 'Villa specials', 'Additional sides']}
              active={activeCategory}
              onSelect={setActiveCategory}
            />
          </div>
          <CategoryPill label="Popular" active />
          <CategoryPill label="Peppersoup" />
          <CategoryPill label="Disabled" />
        </Section>

        {/* Nav items */}
        <Section title="Nav item">
          <div className="w-60 flex flex-col gap-1 p-2 bg-[var(--color-panel-bg)] rounded-card border border-[var(--color-border-subtle)]">
            <NavItem icon={<Home size={20} />} label="Dashboard" state="active" />
            <NavItem icon={<LayoutDashboard size={20} />} label="Orders" badge={5} />
            <NavItem icon={<ClipboardList size={20} />} label="Menu" />
          </div>
        </Section>

        {/* Stat cards */}
        <Section title="Stat card">
          <StatCard
            label="Gross sales"
            value="₦530,545.50"
            delta="10% from yesterday"
            deltaDirection="up"
            className="w-72"
          />
          <StatCard
            label="Orders today"
            value="142"
            delta="3% from yesterday"
            deltaDirection="down"
            className="w-72"
          />
          <StatCard
            label="Avg order value"
            value="₦3,735.00"
            meta="Based on 142 orders"
            className="w-72"
          />
          <StatCard
            label="Gross sales"
            value="₦530,545.50"
            delta="10% from yesterday"
            deltaDirection="up"
            selected
            className="w-72"
          />
        </Section>

        {/* Best seller card */}
        <Section title="Best seller card">
          <div className="flex flex-col w-full max-w-md gap-2">
            <BestSellerCard rank={1} itemName="Catfish peppersoup" category="Peppersoup" gross="₦182,000" orderCount={94} />
            <BestSellerCard rank={2} itemName="Jollof rice" category="Rice dishes" gross="₦145,500" orderCount={72} />
            <BestSellerCard rank={3} itemName="Chapman" category="Drinks" gross="₦58,000" orderCount={116} />
          </div>
        </Section>

        {/* List row */}
        <Section title="List row">
          <div className="w-full max-w-md bg-[var(--color-panel-bg)] rounded-[var(--radius-card)] border border-[var(--color-border-subtle)] overflow-hidden">
            <ListRow
              leading={
                <div className="w-11 h-11 rounded-[10px] bg-[var(--color-brand-primary-muted)] flex items-center justify-center text-[var(--color-brand-primary)] text-[14px] font-semibold">
                  T1
                </div>
              }
              title="Table 1"
              subtitle="Window seat · Main hall · 4 seats"
              value="18 scans"
              meta={<Badge variant="positive">Ordering</Badge>}
              onClick={() => undefined}
            />
            <ListRow
              leading={
                <div className="w-11 h-11 rounded-[10px] bg-[var(--color-page-bg)] flex items-center justify-center text-[var(--color-text-muted)] text-[14px] font-semibold">
                  T2
                </div>
              }
              title="Table 2"
              subtitle="Terrace · 2 seats"
              value="4 scans"
              meta={<Badge variant="default">Empty</Badge>}
              onClick={() => undefined}
            />
          </div>
        </Section>

        {/* Call card */}
        <Section title="Call card">
          <CallCard
            tableNumber={2}
            reason="Get the bill"
            location="Main hall · by the window · 4 guests"
            timer="0:42"
            note="We're paying by transfer, please bring the account details."
            onAccept={() => undefined}
            onPass={() => undefined}
            className="w-80"
          />
        </Section>

        {/* Kitchen ticket */}
        <Section title="Kitchen ticket">
          <KitchenTicket
            tableNumber={4}
            orderId="ORD-2044"
            location="Terrace"
            serverName="Tunde"
            timerLabel="0:45"
            status="new"
            items={[
              { quantity: 2, name: 'Catfish peppersoup', note: 'Large · extra yaji' },
              { quantity: 1, name: 'Fried rice', note: 'With chicken' },
              { quantity: 1, name: 'Chapman', note: 'Less ice' },
            ]}
            allergyNote="Suya well done, please. Nut allergy at this table."
            onAction={() => undefined}
            className="w-80"
          />
        </Section>

        {/* Order cards */}
        <Section title="Order card">
          {(['incoming', 'preparing', 'over_time', 'ready', 'served'] as const).map((status) => (
            <OrderCard
              key={status}
              tableNumber={12}
              orderId="ORD-2041"
              placedTime="Placed 7:34 PM · 2 mins ago · 5 items · 3 plates"
              total="₦18,500.00"
              paymentStatus="paid"
              status={status}
              items={[
                { quantity: 2, name: 'Catfish peppersoup', options: 'Large · Extra fish', price: '₦11,000.00' },
                { quantity: 1, name: 'Jollof rice', options: 'With dodo · Grilled chicken', price: '₦5,500.00' },
                { quantity: 2, name: 'Zobo', options: 'Chilled', price: '₦2,000.00' },
              ]}
              kitchenNote="Note for kitchen: No onions on the suya, please."
              timerLabel={status === 'preparing' ? '14 mins left' : undefined}
              onPrimaryAction={status !== 'served' ? () => undefined : undefined}
              onSecondaryAction={status !== 'served' ? () => undefined : undefined}
              className="w-[520px]"
            />
          ))}
        </Section>

        {/* Waiter tab bar */}
        <Section title="Waiter tab bar">
          <div className="w-96 border border-[var(--color-border-subtle)] rounded-b-card overflow-hidden">
            <WaiterTabBar
              tabs={tabs}
              activeTab={activeTab}
              onTabChange={setActiveTab}
            />
          </div>
        </Section>

        {/* Item cards — Popular */}
        <Section title="Item card — Popular">
          <div className="grid grid-cols-2 gap-3 w-full max-w-sm">
            <ItemCardPopular
              name="Ishiro fusion bowl (Timbre)"
              price="₦7,500.00"
              prepTime="20 minutes"
            />
            <ItemCardPopular
              name="Catfish peppersoup"
              price="₦43,580.77"
              prepTime="15 minutes"
            />
          </div>
        </Section>

        {/* Item cards — Grid */}
        <Section title="Item card — Grid">
          <div className="grid grid-cols-3 gap-3 w-full max-w-sm">
            <ItemCardGrid name="Catfish peppersoup" price="₦89,000" originalPrice="₦189,000" />
            <ItemCardGrid name="Jollof rice" price="₦5,500" variationCount={4} />
            <ItemCardGrid name="Chapman" price="₦2,500" />
          </div>
        </Section>

        {/* Cart bar */}
        <Section title="Cart bar">
          <div className="relative w-full max-w-sm h-24 bg-[var(--color-page-bg)] rounded-[var(--radius-card)] overflow-hidden border border-[var(--color-border-subtle)]">
            <div className="absolute bottom-4 inset-x-4 flex items-center gap-3 h-14 px-4 bg-[#1c1c1e] rounded-pill">
              <span className="flex-1 text-[15px] font-medium text-white">6 orders</span>
              <div className="flex items-center gap-1">
                <div className="w-9 h-9 flex items-center justify-center rounded-full text-white opacity-70">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
                </div>
                <div className="w-9 h-9 flex items-center justify-center rounded-full text-white opacity-70">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
                </div>
              </div>
              <div className="inline-flex items-center h-10 px-5 rounded-pill bg-white text-[var(--color-brand-primary)] text-[14px] font-semibold">
                Checkout
              </div>
            </div>
          </div>
          <CartBar orderCount={6} className="relative inset-auto" />
        </Section>

        {/* Welcome sheet */}
        <Section title="Welcome sheet">
          <div className="w-full max-w-sm bg-[var(--color-page-bg)] rounded-[var(--radius-card)] overflow-hidden border border-[var(--color-border-subtle)]">
            <WelcomeSheet
              restaurantName="Peppersoup Villa"
              locationName="Your current location"
              locationAddress="38 Falomo Road, Apapa, Warri"
            />
          </div>
        </Section>

        {/* Item detail sheet */}
        <Section title="Item detail sheet">
          <div className="w-full max-w-sm bg-[var(--color-page-bg)] rounded-[var(--radius-card)] overflow-hidden border border-[var(--color-border-subtle)]">
            <ItemDetailSheet
              name="Catfish peppersoup"
              price="₦ 43,580.77"
              variations={[
                { label: 'Variation', required: true },
                { label: 'Sides', required: false },
              ]}
              quantity={itemQty}
              onQuantityChange={setItemQty}
            >
              <span className="inline-flex items-center h-7 px-3 rounded-pill bg-[var(--color-panel-bg)] border border-[var(--color-border-subtle)] text-[13px] text-[var(--color-text-primary)]">Peppersoup</span>
              <span className="inline-flex items-center h-7 px-3 rounded-pill bg-[var(--color-panel-bg)] border border-[var(--color-border-subtle)] text-[13px] text-[var(--color-text-primary)]">Catfish</span>
            </ItemDetailSheet>
          </div>
        </Section>

        {/* Waiter call modal */}
        <Section title="Waiter call modal">
          <div className="w-full max-w-sm">
            <WaiterCallModal
              callState="finding"
              reason="Get the bill"
              tableLabel="Table 2"
              etaSeconds={158}
              onCancel={() => undefined}
            />
          </div>
        </Section>

        {/* Waiter status steps */}
        <Section title="Waiter status step">
          <div className="flex flex-col gap-2 w-80 p-4 bg-[var(--color-panel-bg)] rounded-[var(--radius-card)] border border-[var(--color-border-subtle)]">
            <WaiterStatusStep label="Request sent" subtitle="12:31 pm" state="done" />
            <WaiterStatusStep label="On the way" subtitle="Tunde is heading to Table 2" state="active" />
            <WaiterStatusStep label="At your table" subtitle="Usually within 2 minutes" state="pending" />
          </div>
        </Section>

        {/* Appearance option */}
        <Section title="Appearance option">
          <div className="flex flex-col gap-2 w-full max-w-sm">
            <AppearanceOption
              icon={<Sun size={18} />}
              label="Light"
              description="Bright and clear in daylight"
              selected={appearanceSelected === 'light'}
              onClick={() => setAppearanceSelected('light')}
            />
            <AppearanceOption
              icon={<Moon size={18} />}
              label="Dark"
              description="Easier on the eyes at night"
              selected={appearanceSelected === 'dark'}
              onClick={() => setAppearanceSelected('dark')}
            />
          </div>
        </Section>

        {/* Call waiter button */}
        <Section title="Call waiter button">
          <CallWaiterButton onClick={() => undefined} />
        </Section>

        {/* Login method toggle */}
        <Section title="Login method toggle">
          <div className="w-full max-w-sm">
            <LoginMethodToggle value={loginMethod} onChange={setLoginMethod} />
            <span className="text-[13px] text-[var(--color-text-muted)] mt-2 block">Active: {loginMethod}</span>
          </div>
        </Section>

        {/* Billing cycle toggle */}
        <Section title="Billing cycle toggle">
          <BillingCycleToggle value={billingCycle} onChange={setBillingCycle} />
        </Section>

        {/* Resend timer */}
        <Section title="Resend timer">
          <ResendTimer secondsLeft={24} />
          <ResendTimer secondsLeft={0} onResend={() => undefined} />
        </Section>

        {/* Auth top bar */}
        <Section title="Auth top bar">
          <div className="w-full border border-[var(--color-border-subtle)] rounded-[var(--radius-card)] overflow-hidden">
            <AuthTopBar loginLabel="Log in" />
          </div>
        </Section>

        {/* Plan cards */}
        <Section title="Plan card">
          <PlanCard
            name="Starter plan"
            price="₦60,000"
            period="/ year"
            tagline="For a single small restaurant"
            features={['5 staff accounts', '1 kitchen access', 'QR ordering and payments', 'Basic reports', 'AI snap menu']}
          />
          <PlanCard
            name="Pro plan"
            price="₦112,500"
            period="/ year"
            tagline="For busy restaurants growing fast"
            features={['2 kitchen access', '10 staff accounts', 'AI Snap menu', 'Full reports and CSV export', 'Custom staff roles']}
          />
          <PlanCard
            name="Business plan"
            price="₦285,000"
            period="/ year"
            tagline="For groups with several chefs"
            highlighted
            features={['Unlimited kitchen access', 'Unlimited staff', 'Everything in Pro', 'Accounting integrations', 'Priority support']}
          />
        </Section>

        {/* Modal */}
        <Section title="Modal">
          <Button variant="secondary" onClick={() => setModalOpen(true)}>Open modal</Button>
          <Modal open={modalOpen} title="Confirm action" onClose={() => setModalOpen(false)}>
            <p className="text-[14px] leading-5 text-[var(--color-text-muted)] mb-4">
              Are you sure you want to mark this order as served? This cannot be undone.
            </p>
            <div className="flex gap-2 justify-end">
              <Button variant="secondary" onClick={() => setModalOpen(false)}>Cancel</Button>
              <Button variant="primary" onClick={() => setModalOpen(false)}>Confirm</Button>
            </div>
          </Modal>
        </Section>

        {/* Drawer */}
        <Section title="Drawer">
          <Button variant="secondary" onClick={() => setDrawerOpen(true)}>Open drawer</Button>
          <Drawer open={drawerOpen} direction="right" title="Filters" onClose={() => setDrawerOpen(false)}>
            <div className="flex flex-col gap-4">
              <p className="text-[14px] leading-5 text-[var(--color-text-muted)]">Filter options would appear here.</p>
              <Button variant="primary" fullWidth onClick={() => setDrawerOpen(false)}>Apply</Button>
            </div>
          </Drawer>
        </Section>

      </main>
    </div>
  )
}
