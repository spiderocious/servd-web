import { test, expect } from '@playwright/test'
import { readOtpFromRedis } from './helpers/otp'

test.setTimeout(60_000)

function uniqueEmail(): string {
  return `e2e-reports-${Date.now()}-${Math.floor(Math.random() * 10000)}@example.com`
}

async function enterOtp(page: import('@playwright/test').Page, code: string) {
  const firstDigit = page.getByLabel('Digit 1 of 6')
  await firstDigit.click()
  await page.evaluate((c) => {
    const el = document.activeElement as HTMLInputElement
    const nativeSetter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value')!.set!
    nativeSetter.call(el, '')
    const dt = new DataTransfer()
    dt.setData('text', c)
    el.dispatchEvent(new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true }))
  }, code)
}

test('owner can view real report summary, sales, payments, and waiter-calls stats across date ranges', async ({ page }) => {
  const email = uniqueEmail()

  await page.goto('/onboarding/sign-up')
  await page.getByLabel('Full name').fill('E2E Reports Owner')
  await page.getByLabel('Business name').fill('E2E Reports Restaurant')
  await page.getByLabel('Email address').fill(email)
  await page.getByLabel('Phone number').fill('08055556677')
  await page.getByLabel('Restaurant type').selectOption({ index: 1 })
  await page.getByLabel('State').selectOption('Lagos')
  await page.getByLabel('LGA').selectOption({ index: 1 })
  await page.getByRole('button', { name: 'Continue' }).click()

  await expect(page).toHaveURL(/\/onboarding\/enter-code/)
  const code = readOtpFromRedis(email)
  await enterOtp(page, code)
  await page.getByRole('button', { name: 'Log in' }).click()
  await expect(page).toHaveURL(/\/onboarding\/plan/, { timeout: 10_000 })

  // --- Report summary: real stat tiles for a brand-new business with no orders yet ---
  await page.goto('/owner/reports')
  await expect(page.getByRole('heading', { name: 'Report summary' })).toBeVisible({ timeout: 15_000 })
  await expect(page.getByText('Orders').first()).toBeVisible()
  await expect(page.getByText('₦0.00').first()).toBeVisible()
  await expect(
    page.getByText(/No items sold in this period yet/),
  ).toBeVisible()

  const ranges = page.getByRole('radiogroup', { name: 'Date range' })
  await ranges.getByRole('radio', { name: 'Last 30 days' }).click()
  await expect(ranges.getByRole('radio', { name: 'Last 30 days' })).toHaveAttribute('aria-checked', 'true')

  // --- Sales report: in-app nav (not page.goto) to avoid burning the shared auth rate-limit slot ---
  const sideNav = page.getByRole('navigation').filter({ has: page.getByRole('link', { name: 'Sales report' }) })
  await sideNav.getByRole('link', { name: 'Sales report', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Sales report' })).toBeVisible({ timeout: 15_000 })
  await expect(page.getByText('Gross sales').first()).toBeVisible()
  await expect(page.getByText('Voided orders').first()).toBeVisible()
  await expect(page.getByText(/A breakdown by item or category isn.t available yet/)).toBeVisible()

  // --- Sales by payment method: real empty state for an account with no paid orders ---
  await sideNav.getByRole('link', { name: 'Sales by payment method' }).click()
  await expect(page.getByRole('heading', { name: 'Sales by payment method' })).toBeVisible({ timeout: 15_000 })
  await expect(page.getByText('No paid orders in this period yet.')).toBeVisible()

  // --- Waiter calls: real stat tiles up top, honest sample-data disclosure for the rest ---
  await sideNav.getByRole('link', { name: 'Waiter calls' }).click()
  await expect(page.getByRole('heading', { name: 'Waiter calls' })).toBeVisible({ timeout: 15_000 })
  await expect(page.getByText('Calls').first()).toBeVisible()
  await expect(page.getByText('Avg response time').first()).toBeVisible()
  await expect(page.getByText(/The stat tiles, by-waiter and by-reason breakdowns above are real/)).toBeVisible()
  // The individual call-request list below the disclosure is still sample data this stage.
  await expect(page.getByText('By waiter')).toBeVisible()
})
