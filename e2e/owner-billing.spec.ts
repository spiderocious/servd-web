import { test, expect } from '@playwright/test'
import { readOtpFromRedis } from './helpers/otp'

test.setTimeout(60_000)

function uniqueEmail(): string {
  return `e2e-billing-${Date.now()}-${Math.floor(Math.random() * 10000)}@example.com`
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

test('owner can view real billing, change plan, and cancel/pause/resume follow the real backend state machine', async ({
  page,
}) => {
  const email = uniqueEmail()

  await page.goto('/onboarding/sign-up')
  await page.getByLabel('Full name').fill('E2E Billing Owner')
  await page.getByLabel('Business name').fill('E2E Billing Restaurant')
  await page.getByLabel('Email address').fill(email)
  await page.getByLabel('Phone number').fill('08033334444')
  await page.getByLabel('Restaurant type').selectOption({ index: 1 })
  await page.getByLabel('State').selectOption('Lagos')
  await page.getByLabel('LGA').selectOption({ index: 1 })
  await page.getByRole('button', { name: 'Continue' }).click()

  await expect(page).toHaveURL(/\/onboarding\/enter-code/)
  const code = readOtpFromRedis(email)
  await enterOtp(page, code)
  await page.getByRole('button', { name: 'Log in' }).click()
  await expect(page).toHaveURL(/\/onboarding\/plan/, { timeout: 10_000 })

  // --- Billing tab: fresh signup starts trialing on Starter, no card on file ---
  await page.goto('/owner/settings/billing')
  await expect(page.getByRole('heading', { name: 'Starter plan' })).toBeVisible({ timeout: 15_000 })
  await expect(page.getByText('Trial')).toBeVisible()
  await expect(page.getByText('No card on file')).toBeVisible()
  // A trialing subscription can't be paused (no bill to pause yet) — Cancel is the only action,
  // not Resume, since nothing has been paused or scheduled-cancelled yet.
  await expect(page.getByRole('button', { name: 'Cancel plan' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Resume plan' })).not.toBeVisible()

  // --- Change plan: real catalogue, real prices, switching persists ---
  await page.getByRole('button', { name: 'Change plan' }).click()
  await expect(page).toHaveURL(/\/owner\/settings\/billing\/plan/)
  await expect(page.getByText('₦5,000.00').first()).toBeVisible({ timeout: 10_000 })
  await expect(page.getByText('₦15,000.00').first()).toBeVisible()
  await expect(page.getByText('₦40,000.00').first()).toBeVisible()

  // Scope to the smallest wrapping card (the one Tailwind gives rounded-[14px]), not an outer
  // container that also contains the heading — a plain div-containing-text filter matches both.
  const proCard = page
    .locator('div.rounded-\\[14px\\]')
    .filter({ has: page.getByRole('heading', { name: 'Pro plan' }) })
  await proCard.getByRole('button', { name: 'Select plan' }).click()
  await page.getByRole('button', { name: /Upgrade to Pro/ }).click()
  await expect(page).toHaveURL(/\/owner\/settings\/billing$/, { timeout: 10_000 })
  await expect(page.getByRole('heading', { name: 'Pro plan' })).toBeVisible()

  // --- Pause is rejected cleanly while trialing (real backend rule, not a frontend bug) ---
  await page.getByRole('button', { name: 'Cancel plan' }).click();
  await page.getByRole('button', { name: 'Pause plan' }).click()
  await expect(page.getByText("Only an active subscription can be paused.")).toBeVisible({ timeout: 10_000 })
  await page.getByRole('button', { name: 'Keep my plan' }).click()

  // --- Cancel schedules a period-end cancellation; no misleading "Resume plan" appears for it ---
  await page.getByRole('button', { name: 'Cancel plan' }).click()
  await page.getByRole('dialog', { name: 'Cancel your Pro plan?' }).getByRole('button', { name: 'Cancel plan' }).click()
  await expect(page.getByText(/Pro plan cancelled\. It stays active until/)).toBeVisible({ timeout: 10_000 })
  await expect(page.getByText('Ends', { exact: false })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Resume plan' })).not.toBeVisible()
  await expect(page.getByRole('button', { name: 'Cancel plan' })).not.toBeVisible()
  await expect(page.getByRole('button', { name: 'Change plan' })).toBeVisible()

  // --- No invoices yet for a trial-only business ---
  await expect(page.getByText('No invoices yet.')).toBeVisible()
})
