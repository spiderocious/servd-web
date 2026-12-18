import { test, expect } from '@playwright/test'
import { readOtpFromRedis } from './helpers/otp'

// Only ONE /auth/* call pair (signup + its OTP) is used for this whole file, following
// owner-tables.spec.ts's convention — the shared per-IP auth rate limiter only covers /auth/*.
test.setTimeout(60_000)

function uniqueEmail(): string {
  return `e2e-menu-${Date.now()}-${Math.floor(Math.random() * 10000)}@example.com`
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

test('owner can create a menu group, add a dish with a new category, edit it, and delete it', async ({ page }) => {
  const email = uniqueEmail()

  await page.goto('/onboarding/sign-up')
  await page.getByLabel('Full name').fill('E2E Menu Owner')
  await page.getByLabel('Business name').fill('E2E Menu Restaurant')
  await page.getByLabel('Email address').fill(email)
  await page.getByLabel('Phone number').fill('08033334444')
  await page.getByLabel('Restaurant type').selectOption({ index: 1 })
  // Lagos specifically: see notice.md — most other states cascade to an empty, disabled LGA
  // select and hang this test waiting for an option that never appears.
  await page.getByLabel('State').selectOption('Lagos')
  await page.getByLabel('LGA').selectOption({ index: 1 })
  await page.getByRole('button', { name: 'Continue' }).click()

  await expect(page).toHaveURL(/\/onboarding\/enter-code/)
  const code = readOtpFromRedis(email)
  await enterOtp(page, code)
  await page.getByRole('button', { name: 'Log in' }).click()
  await expect(page).toHaveURL(/\/onboarding\/plan/, { timeout: 10_000 })

  await page.goto('/owner/menu')
  // A full page.goto() (unlike the app's own SPA navigation) drops the in-memory access token, so
  // the very first render here depends on AuthProvider's refresh-token bootstrap (GET /auth/me,
  // refreshing once on its 401) resolving before RequireAuth's redirect effect runs — occasionally
  // slower than the default 5s assertion timeout on a cold page load.
  await expect(page.getByRole('button', { name: '+ Add menu' })).toBeVisible({ timeout: 15_000 })

  // Create a menu group (POST /owner/menu-groups) via "Enter manually"
  await page.getByRole('button', { name: '+ Add menu' }).click()
  await expect(page.getByText('Create a menu')).toBeVisible()
  await page.getByPlaceholder('Lunch menu').fill('E2E CRUD Menu')
  await page.getByText('Enter manually').click()

  await expect(page.getByText('Add menu items')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Publish to E2E CRUD Menu' })).toBeVisible()

  // Fill in one dish, creating a brand-new category inline (POST /owner/menu-groups/:id/categories,
  // then POST /owner/menu-groups/:id/items) — this is the flow that previously hit SV-MENU-ERR-0001
  // because the category's local `pending-` id never resolved to the real one before the item POST.
  await page.getByPlaceholder('e.g. Catfish peppersoup').fill('E2E Jollof Rice')
  await page.getByRole('button', { name: 'Category' }).click()
  const categorySearch = page.getByPlaceholder('Search or create a category')
  await categorySearch.fill('E2E Rice Dishes')
  await page.getByText('Create "E2E Rice Dishes"').click()
  await page.getByPlaceholder('0.00').fill('3500')

  await page.getByRole('button', { name: 'Publish to E2E CRUD Menu' }).click()

  // Publish navigates to the group screen once both the category and item POSTs succeed.
  await expect(page).toHaveURL(/\/owner\/menu\/[0-9a-f-]+$/, { timeout: 10_000 })
  await expect(page.getByRole('heading', { name: 'E2E CRUD Menu' })).toBeVisible()
  await expect(page.getByText('E2E Jollof Rice').first()).toBeVisible()
  await expect(page.getByText('₦3,500.00').first()).toBeVisible()

  // Categories tab reflects the one real category the item was created under.
  await page.getByText('Categories', { exact: false }).first().click()
  await expect(page.getByText('1 dish').first()).toBeVisible()

  // Edit (PATCH /owner/items/:itemId) — mark the dish sold out from the row menu.
  await page.getByText('All items', { exact: false }).first().click()
  const actionsButton = page.getByRole('button', { name: 'Actions for E2E Jollof Rice' })
  // The menu panel's real position is set by a useLayoutEffect, one render after it first mounts
  // at a {-9999,-9999} fallback. Playwright's actionability wait can sample the panel's bounding
  // box in that single in-between frame, decide the (stale) position is already stable, and fire
  // a mousedown there — which lands outside the panel and trips the popover's click-outside
  // handler, closing the menu before the real click registers. Re-opening the menu and retrying
  // the click on failure is a simple, robust way to ride out that one-frame race.
  async function openRowMenuAndClick(itemText: string) {
    for (let attempt = 0; attempt < 3; attempt++) {
      await actionsButton.click()
      const item = page.getByText(itemText)
      try {
        await item.click({ timeout: 3_000 })
        return
      } catch {
        // Menu likely closed itself mid-click from the positioning race; retry from a fresh open.
      }
    }
    throw new Error(`Could not click "${itemText}" in the row menu after 3 attempts`)
  }

  await openRowMenuAndClick('Mark as sold out')
  await expect(page.getByText('Sold out').first()).toBeVisible({ timeout: 10_000 })

  // Delete (DELETE /owner/items/:itemId) via the row menu.
  await openRowMenuAndClick('Delete dish')
  await expect(page.getByText('No dishes match this view.')).toBeVisible({ timeout: 10_000 })
})
