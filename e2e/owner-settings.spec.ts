import { test, expect } from '@playwright/test'
import { readOtpFromRedis } from './helpers/otp'

test.setTimeout(60_000)

function uniqueEmail(): string {
  return `e2e-settings-${Date.now()}-${Math.floor(Math.random() * 10000)}@example.com`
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

test('owner can edit real profile, round-trip preferences, and manage taxes end to end', async ({ page }) => {
  const email = uniqueEmail()

  await page.goto('/onboarding/sign-up')
  await page.getByLabel('Full name').fill('E2E Settings Owner')
  await page.getByLabel('Business name').fill('E2E Settings Restaurant')
  await page.getByLabel('Email address').fill(email)
  await page.getByLabel('Phone number').fill('08055556666')
  await page.getByLabel('Restaurant type').selectOption({ index: 1 })
  await page.getByLabel('State').selectOption('Lagos')
  await page.getByLabel('LGA').selectOption({ index: 1 })
  await page.getByRole('button', { name: 'Continue' }).click()

  await expect(page).toHaveURL(/\/onboarding\/enter-code/)
  const code = readOtpFromRedis(email)
  await enterOtp(page, code)
  await page.getByRole('button', { name: 'Log in' }).click()
  await expect(page).toHaveURL(/\/onboarding\/plan/, { timeout: 10_000 })

  // --- Profile tab: real business fields, read-only branch address, real account identity ---
  await page.goto('/owner/settings')
  await expect(page.getByLabel('Restaurant name')).toHaveValue('E2E Settings Restaurant', { timeout: 15_000 })
  await expect(page.getByText('E2E Settings Owner')).toBeVisible()
  await expect(page.getByText(email)).toBeVisible()

  await page.getByLabel('Restaurant name').fill('E2E Settings Restaurant (Renamed)')
  await page.getByRole('button', { name: 'Save changes' }).click()
  await expect(page.getByLabel('Restaurant name')).toHaveValue('E2E Settings Restaurant (Renamed)')

  // --- Preferences tab: toggle round-trips through the real settings blob ---
  // In-app navigation (not page.goto) for every tab switch from here on — a full navigation drops
  // the in-memory access token and forces a refresh-bootstrap, which costs a shared per-IP
  // /auth/* rate-limit slot (FLAG-10); the tab bar's client-side router links don't. Scoped to the
  // tab bar nav since the header's "Account" dropdown has menu items with the same labels.
  const tabs = page.getByRole('navigation', { name: 'Settings sections' })
  await tabs.getByRole('link', { name: 'Preferences' }).click()
  const acceptToggle = page.getByRole('switch', { name: 'Accept orders automatically' })
  await expect(acceptToggle).toBeVisible({ timeout: 15_000 })
  await acceptToggle.click()
  await page.getByRole('button', { name: 'Save changes' }).click()

  // Re-enter the tab (not a full reload) to confirm the toggle was actually persisted server-side,
  // not just held in local component state.
  await tabs.getByRole('link', { name: 'Profile' }).click()
  await tabs.getByRole('link', { name: 'Preferences' }).click()
  await expect(acceptToggle).toBeChecked({ timeout: 15_000 })

  // --- Taxes tab: create, live preview recalculates, edit, pause/resume ---
  await tabs.getByRole('link', { name: 'Taxes' }).click()
  await expect(page.getByText('No taxes yet.')).toBeVisible({ timeout: 15_000 })

  await page.getByRole('button', { name: '+  New tax' }).click()
  await page.getByLabel('Tax name').fill('VAT')
  await page.getByLabel('Rate').fill('7.5')
  await page.getByRole('button', { name: 'Create tax' }).click()

  const vatRow = page.getByRole('row', { name: /^VAT/ })
  await expect(vatRow).toBeVisible({ timeout: 10_000 })
  await expect(vatRow.getByText('7.5%')).toBeVisible()
  await expect(page.getByText(/comes to ₦5,375\.00 \(₦375\.00 VAT\)/)).toBeVisible()

  await vatRow.getByRole('button', { name: 'Actions for VAT' }).click()
  await page.getByRole('menuitem', { name: 'Pause' }).click()
  await expect(vatRow.getByText('Paused')).toBeVisible()
  await expect(page.getByText('no taxes are added on top')).toBeVisible()

  await vatRow.getByRole('button', { name: 'Actions for VAT' }).click()
  await page.getByRole('menuitem', { name: 'Resume' }).click()
  await expect(vatRow.getByText('Active')).toBeVisible()

  // The name cell is rendered as role="cell" (overriding its native button role), not role="button"
  // — accessible-role queries must match that, not the generic role a <button> would otherwise get.
  await vatRow.getByRole('cell', { name: 'VAT', exact: true }).click()
  await page.getByLabel('Rate').fill('10')
  await page.getByRole('button', { name: 'Save changes' }).click()
  await expect(vatRow.getByText('10%')).toBeVisible()
  await expect(page.getByText(/comes to ₦5,500\.00 \(₦500\.00 VAT\)/)).toBeVisible()
})
