import { test, expect } from '@playwright/test'
import { readOtpFromRedis } from './helpers/otp'

// Only ONE /auth/* call pair (signup + its OTP) is used for this whole file — table/area endpoints
// (EP.OWNER_TABLES, EP.OWNER_BUSINESS_AREAS, EP.OWNER_BUSINESS_BRANCH_AREAS) are NOT under the
// shared per-IP auth rate limiter (FLAG-10), so once signed in, this suite can exercise them freely.
test.setTimeout(60_000)

function uniqueEmail(): string {
  return `e2e-tables-${Date.now()}-${Math.floor(Math.random() * 10000)}@example.com`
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

test('owner can create an area, create a table, view its QR, pause it, and delete it', async ({ page }) => {
  const email = uniqueEmail()

  await page.goto('/onboarding/sign-up')
  await page.getByLabel('Full name').fill('E2E Tables Owner')
  await page.getByLabel('Business name').fill('E2E Tables Restaurant')
  await page.getByLabel('Email address').fill(email)
  await page.getByLabel('Phone number').fill('08011112222')
  await page.getByLabel('Restaurant type').selectOption({ index: 1 })
  // Lagos specifically: the sign-up mock's lgaByState only has entries for Lagos/FCT-Abuja/Rivers
  // (see notice.md) — most other states, including the alphabetically-first "Abia", cascade to an
  // empty, disabled LGA select and would hang this test waiting for an option that never appears.
  await page.getByLabel('State').selectOption('Lagos')
  await page.getByLabel('LGA').selectOption({ index: 1 })
  await page.getByRole('button', { name: 'Continue' }).click()

  await expect(page).toHaveURL(/\/onboarding\/enter-code/)
  const code = readOtpFromRedis(email)
  await enterOtp(page, code)
  await page.getByRole('button', { name: 'Log in' }).click()
  await expect(page).toHaveURL(/\/onboarding\/plan/, { timeout: 10_000 })

  await page.goto('/owner/tables')
  await expect(page.getByText('No tables yet.').first()).toBeVisible()

  // Create an area inline from the New table drawer (POST /owner/business/areas)
  await page.getByRole('button', { name: 'New table' }).click()
  await expect(page.getByText('Step 1 of 3')).toBeVisible()
  await page.getByRole('button', { name: 'Select an area' }).click()
  await page.getByRole('button', { name: 'Add a new area' }).click()
  await page.getByPlaceholder('Area name').fill('Main Hall')
  await page.getByPlaceholder('Area name').press('Enter')
  await expect(page.getByRole('button', { name: /Main Hall/ })).toBeVisible()

  // Step 2: ordering (menu-groups placeholder, accept-orders toggle)
  await page.getByRole('button', { name: 'Continue' }).click()
  await expect(page.getByText("You haven't created any menus yet")).toBeVisible()

  // Step 3: QR styling, then real create (POST /owner/tables + GET /owner/tables/:id/qr)
  await page.getByRole('button', { name: 'Continue' }).click()
  await expect(page.getByText('Generated after you create the table')).toBeVisible()
  await page.getByRole('button', { name: 'Create table & QR' }).click()

  await expect(page.getByText('Table created')).toBeVisible({ timeout: 10_000 })
  await expect(page.getByText(/getservd\.io\/t\//)).toBeVisible()
  await page.getByRole('button', { name: 'Done' }).click()

  // Row now reflects the real created table
  await expect(page.getByText('Main Hall', { exact: true }).first()).toBeVisible()
  await expect(page.getByText('Active').first()).toBeVisible()

  // View QR drawer fetches real QR + scan count
  await page.getByRole('button', { name: 'View QR' }).first().click()
  await expect(page.getByText(/getservd\.io\/t\//).first()).toBeVisible({ timeout: 10_000 })
  await expect(page.getByText(/scans today/)).toBeVisible()

  // Pause (POST /owner/tables/:id/pause) from inside the drawer
  await page.getByRole('button', { name: 'Pause ordering' }).click()
  await expect(page.getByRole('button', { name: 'Resume ordering' })).toBeVisible()
  await page.getByRole('button', { name: 'Close' }).click()
  await expect(page.getByText('Paused').first()).toBeVisible()

  // Delete (DELETE /owner/tables/:id) via the row menu
  await page.getByRole('button', { name: 'Table actions' }).first().click()
  await page.getByRole('menuitem', { name: 'Delete table' }).click()
  await expect(page.getByText('No tables yet.').first()).toBeVisible({ timeout: 10_000 })
})
