import { test, expect } from '@playwright/test'
import { readOtpFromRedis } from './helpers/otp'

// Only ONE /auth/* call pair (signup + its OTP) is used for this whole file, following the
// established convention (FLAG-10) — table/menu endpoints aren't under the shared auth rate limit.
// Budget includes a real ~30s wait for the order's incoming -> preparing auto-advance (see
// order.types.go) to confirm the live order tracker (use-order-track.ts) actually polls and
// updates, not just that the initial "incoming" copy renders.
test.setTimeout(120_000)

function uniqueEmail(): string {
  return `e2e-guest-${Date.now()}-${Math.floor(Math.random() * 10000)}@example.com`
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

test('guest can scan a real QR token, order a dish, call a waiter, and launch the demo checkout', async ({ page, context }) => {
  const email = uniqueEmail()

  // --- Owner setup: sign up, create a table (real QR token), publish a live menu item ---
  await page.goto('/onboarding/sign-up')
  await page.getByLabel('Full name').fill('E2E Guest Owner')
  await page.getByLabel('Business name').fill('E2E Guest Restaurant')
  await page.getByLabel('Email address').fill(email)
  await page.getByLabel('Phone number').fill('08099990000')
  await page.getByLabel('Restaurant type').selectOption({ index: 1 })
  await page.getByLabel('State').selectOption('Lagos')
  await page.getByLabel('LGA').selectOption({ index: 1 })
  await page.getByRole('button', { name: 'Continue' }).click()

  await expect(page).toHaveURL(/\/onboarding\/enter-code/)
  const code = readOtpFromRedis(email)
  await enterOtp(page, code)
  await page.getByRole('button', { name: 'Log in' }).click()
  await expect(page).toHaveURL(/\/onboarding\/plan/, { timeout: 10_000 })

  // Table + QR token
  await page.goto('/owner/tables')
  await expect(page.getByRole('button', { name: 'New table' })).toBeVisible({ timeout: 15_000 })
  await page.getByRole('button', { name: 'New table' }).click()
  await expect(page.getByText('Step 1 of 3')).toBeVisible()
  await page.getByRole('button', { name: 'Select an area' }).click()
  await page.getByRole('button', { name: 'Add a new area' }).click()
  await page.getByPlaceholder('Area name').fill('Guest E2E Floor')
  await page.getByPlaceholder('Area name').press('Enter')
  await page.getByRole('button', { name: 'Continue' }).click()
  await page.getByRole('button', { name: 'Continue' }).click()
  await page.getByRole('button', { name: 'Create table & QR' }).click()
  await expect(page.getByText('Table created')).toBeVisible({ timeout: 10_000 })

  const qrUrlText = await page.getByText(/getservd\.io\/t\//).textContent()
  const tableToken = qrUrlText?.split('/t/').pop()?.trim()
  if (!tableToken) throw new Error('Could not read the real table QR token from the created-table panel')
  await page.getByRole('button', { name: 'Done' }).click()

  // Menu: one item, no variations/sides — publish then go live
  const sideNav = page.getByRole('navigation').filter({ has: page.getByRole('link', { name: 'Menus' }) })
  await sideNav.getByRole('link', { name: 'Menus' }).click()
  await expect(page.getByRole('button', { name: '+ Add menu' })).toBeVisible({ timeout: 15_000 })
  await page.getByRole('button', { name: '+ Add menu' }).click()
  await page.getByPlaceholder('Lunch menu').fill('E2E Guest Menu')
  await page.getByText('Enter manually').click()
  await expect(page.getByText('Add menu items')).toBeVisible()
  await page.getByPlaceholder('e.g. Catfish peppersoup').fill('E2E Guest Jollof')
  await page.getByRole('button', { name: 'Category' }).click()
  await page.getByPlaceholder('Search or create a category').fill('E2E Mains')
  await page.getByText('Create "E2E Mains"').click()
  await page.getByPlaceholder('0.00').fill('4000')
  await page.getByRole('button', { name: 'Publish to E2E Guest Menu' }).click()
  await expect(page).toHaveURL(/\/owner\/menu\/[0-9a-f-]+$/, { timeout: 10_000 })

  await sideNav.getByRole('link', { name: 'Menus' }).click()
  await expect(page.getByRole('heading', { name: 'Menus' })).toBeVisible({ timeout: 10_000 })
  await expect(page.getByText('E2E Guest Menu').first()).toBeVisible()
  await page.getByRole('switch').first().click()

  // --- Guest: a fresh, unauthenticated context — the guest app never has an access token ---
  const guestPage = await context.newPage()
  await guestPage.goto(`/t/${tableToken}`)
  await expect(guestPage).toHaveURL(new RegExp(`/customer/menu/${tableToken}$`), { timeout: 10_000 })
  await expect(guestPage.getByText('E2E Guest Jollof').first()).toBeVisible({ timeout: 10_000 })
  await expect(guestPage.getByText('₦ 4,000.00').first()).toBeVisible()

  // Open the item: no variations/sides on this item, so "Add to cart" must be enabled immediately.
  await guestPage.getByRole('button', { name: 'View E2E Guest Jollof' }).click()
  const addToCart = guestPage.getByRole('button', { name: 'Add to cart' })
  await expect(addToCart).toBeEnabled()
  await addToCart.click()
  await expect(guestPage.getByText('1 order added').first()).toBeVisible({ timeout: 10_000 })

  // Checkout: real POST /orders/:tableToken
  await guestPage.getByRole('button', { name: 'Checkout' }).first().click()
  await expect(guestPage.getByText('Your basket')).toBeVisible()
  await expect(guestPage.getByText('₦4,000.00').first()).toBeVisible()
  await guestPage.getByRole('button', { name: 'Send order' }).click()
  await expect(guestPage.getByText('Order sent to the kitchen')).toBeVisible({ timeout: 10_000 })

  // Live order tracking: the backend auto-advances incoming -> preparing 30s after placedAt (no
  // SSE for guests, so use-order-track.ts polls GET /orders/ref/:ref/track every 5s). Confirms the
  // poll loop actually observes and renders the real status change, not just the initial state.
  await expect(guestPage.getByText('Your order is being prepared')).toBeVisible({ timeout: 40_000 })

  // Pay now launches the demo mock-checkout page with the real order ref + amount.
  await guestPage.getByRole('button', { name: 'Pay now' }).click()
  await expect(guestPage).toHaveURL(/\/mock-checkout\?ref=.+&amount=400000&currency=NGN/, { timeout: 10_000 })
  await expect(guestPage.getByText('₦4,000.00').first()).toBeVisible()
  await guestPage.getByRole('button', { name: 'Pay ₦4,000.00' }).click()
  await expect(guestPage.getByText('Payment confirmed')).toBeVisible({ timeout: 10_000 })
  await guestPage.getByRole('button', { name: 'Back to the app' }).click()
  await expect(guestPage).toHaveURL(new RegExp(`/customer/menu/${tableToken}$`), { timeout: 10_000 })

  // Call waiter: real POST /calls/:tableToken + GET /ref/call-reasons-backed reasons.
  await guestPage.getByRole('button', { name: 'Call waiter' }).first().click()
  await expect(guestPage.getByText('What do you need?')).toBeVisible({ timeout: 10_000 })
  await guestPage.getByRole('radio', { name: 'Ask a question' }).click()
  await guestPage.getByRole('button', { name: 'Call waiter' }).last().click()
  await expect(guestPage.getByText('Finding you a waiter')).toBeVisible({ timeout: 10_000 })
  await guestPage.getByRole('button', { name: 'Cancel request' }).click()
  await expect(guestPage.getByText('Finding you a waiter')).not.toBeVisible()
})
