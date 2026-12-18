import { test, expect } from '@playwright/test'
import { readOtpFromRedis } from './helpers/otp'
import { readOnlyTableToken, readItemIdByName } from './helpers/db'

// Only ONE /auth/* call pair (signup + its OTP) is used for this whole file, following
// owner-tables.spec.ts's and owner-menu.spec.ts's convention — the shared per-IP auth rate limiter
// only covers /auth/*; the guest order-placement call below is NOT under it.
test.setTimeout(60_000)

const BUSINESS_NAME = 'E2E Finance Restaurant'

function uniqueEmail(): string {
  return `e2e-finance-${Date.now()}-${Math.floor(Math.random() * 10000)}@example.com`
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

test('owner can see a real paid sale, refund it, and manage payout accounts + requests', async ({
  page,
  request,
}) => {
  const email = uniqueEmail()

  await page.goto('/onboarding/sign-up')
  await page.getByLabel('Full name').fill('E2E Finance Owner')
  await page.getByLabel('Business name').fill(BUSINESS_NAME)
  await page.getByLabel('Email address').fill(email)
  await page.getByLabel('Phone number').fill('08055556666')
  await page.getByLabel('Restaurant type').selectOption({ index: 1 })
  // Lagos specifically: see notice.md — most other states cascade to an empty, disabled LGA
  // select and hang this test waiting for an option that never appears.
  await page.getByLabel('State').selectOption('Lagos')
  await page.getByLabel('LGA').selectOption({ index: 1 })
  await page.getByRole('button', { name: 'Continue' }).click()

  await expect(page).toHaveURL(/\/onboarding\/enter-code/)
  const code = readOtpFromRedis(email)
  await enterOtp(page, code)
  // Capture the signup response's own access token directly, rather than minting a second one later
  // via a separate /auth/refresh call: that second call would rotate the refresh token server-side
  // without the live page's in-memory token-store knowing, and the next full page.goto() (which
  // always drops the in-memory access token, forcing a refresh-token bootstrap) would then log the
  // browser out using a refresh token the server no longer recognizes as current. Note: this OTP
  // screen posts to /auth/signup (not /auth/login) when reached via the sign-up flow — enter-code-
  // screen.tsx branches on `from === 'signup'` and only ever calls EP.AUTH_LOGIN for a *returning*
  // login's OTP entry.
  const signupResPromise = page.waitForResponse((res) => res.url().includes('/auth/signup') && res.ok())
  await page.getByRole('button', { name: 'Log in' }).click()
  const signupJson = await (await signupResPromise).json()
  const staffAccessToken: string = signupJson.data.tokens.accessToken
  await expect(page).toHaveURL(/\/onboarding\/plan/, { timeout: 10_000 })

  // --- seed a table (Stage B's flow) ---
  await page.goto('/owner/tables')
  await expect(page.getByText('No tables yet.').first()).toBeVisible({ timeout: 15_000 })
  await page.getByRole('button', { name: 'New table' }).click()
  await expect(page.getByText('Step 1 of 3')).toBeVisible()
  await page.getByRole('button', { name: 'Select an area' }).click()
  await page.getByRole('button', { name: 'Add a new area' }).click()
  await page.getByPlaceholder('Area name').fill('Main Floor')
  await page.getByPlaceholder('Area name').press('Enter')
  await expect(page.getByRole('button', { name: /Main Floor/ })).toBeVisible()
  await page.getByRole('button', { name: 'Continue' }).click()
  await expect(page.getByText("You haven't created any menus yet")).toBeVisible()
  await page.getByRole('button', { name: 'Continue' }).click()
  await expect(page.getByText('Generated after you create the table')).toBeVisible()
  await page.getByRole('button', { name: 'Create table & QR' }).click()
  await expect(page.getByText('Table created')).toBeVisible({ timeout: 10_000 })
  await page.getByRole('button', { name: 'Done' }).click()

  // --- seed a priced menu item (Stage C's flow) ---
  await page.goto('/owner/menu')
  await expect(page.getByRole('button', { name: '+ Add menu' })).toBeVisible({ timeout: 15_000 })
  await page.getByRole('button', { name: '+ Add menu' }).click()
  await expect(page.getByText('Create a menu')).toBeVisible()
  await page.getByPlaceholder('Lunch menu').fill('E2E Finance Menu')
  await page.getByText('Enter manually').click()
  await expect(page.getByText('Add menu items')).toBeVisible()
  await page.getByPlaceholder('e.g. Catfish peppersoup').fill('E2E Jollof Rice')
  await page.getByRole('button', { name: 'Category' }).click()
  await page.getByPlaceholder('Search or create a category').fill('Mains')
  await page.getByText('Create "Mains"').click()
  await page.getByPlaceholder('0.00').fill('2500')
  await page.getByRole('button', { name: 'Publish to E2E Finance Menu' }).click()
  await expect(page).toHaveURL(/\/owner\/menu\/[0-9a-f-]+$/, { timeout: 10_000 })

  // --- seed a real paid order: no guest-ordering UI exists yet (Stage G), so place + pay it via
  // the real backend API directly, same as a guest's device and a cashier's terminal would ---
  const tableToken = readOnlyTableToken(BUSINESS_NAME)
  const itemId = readItemIdByName(BUSINESS_NAME, 'E2E Jollof Rice')

  const orderRes = await request.post(`http://localhost:8090/api/v1/orders/${tableToken}`, {
    data: { lines: [{ itemId, qty: 1 }] },
  })
  expect(orderRes.ok()).toBeTruthy()
  const orderJson = await orderRes.json()
  const orderId: string = orderJson.data.id

  const payRes = await request.post('http://localhost:8090/api/v1/staff/payments/cash', {
    headers: { Authorization: `Bearer ${staffAccessToken}`, 'Idempotency-Key': crypto.randomUUID() },
    data: { orderId },
  })
  expect(payRes.ok()).toBeTruthy()

  // --- Finance: Sales tab shows the real paid order ---
  await page.goto('/owner/payouts')
  const salesRow = page.getByRole('row', { name: /#SV-/ })
  await expect(salesRow).toBeVisible({ timeout: 15_000 })
  await expect(salesRow.getByText('Paid')).toBeVisible()

  // Click the sales-history row itself (not the "Paid 1" tab above it, and not the stat tiles,
  // which also render "₦2,500.00" text and precede the table in DOM order).
  await salesRow.click()
  await expect(page.getByText('Net received')).toBeVisible()
  await expect(page.getByText('₦2,500.00 paid · nothing refunded')).toBeVisible()

  // --- refund it, confirm the drawer and list both update ---
  await page.getByRole('button', { name: 'Refund' }).click()
  await expect(page.getByText('₦2,500.00 paid · ₦2,500.00 refunded')).toBeVisible({ timeout: 10_000 })
  await expect(salesRow.getByText('Refunded')).toBeVisible()

  // --- Payout accounts: add + verify + default ---
  // The drawer is a modal dialog overlaying the page; it must be closed before clicking anything
  // behind it (the sidebar/tab nav), or the click silently lands on the overlay instead.
  await page.getByRole('button', { name: 'Close' }).first().click()
  await page.getByRole('link', { name: 'Payout accounts' }).click()
  await expect(page.getByText('No payout accounts yet.')).toBeVisible()
  await page.getByRole('button', { name: '+ Add account' }).click()
  await page.getByPlaceholder('0123456789').fill('0123456789')
  await expect(page.getByText(/MOCK ACCOUNT/)).toBeVisible({ timeout: 10_000 })
  await page.getByRole('button', { name: 'Add account', exact: true }).click()
  await expect(page.getByText(/MOCK ACCOUNT 0123456789/)).toBeVisible({ timeout: 10_000 })
  await page.getByRole('button', { name: 'Make default' }).click()
  await expect(page.getByText('Default').first()).toBeVisible()

  // --- Payout requests: insufficient-balance error surfaces cleanly (fee left the balance
  // negative after the refund above — see flagged.md FLAG-16) ---
  await page.getByRole('link', { name: 'Payout requests' }).click()
  await page.getByRole('button', { name: '+ Request payout' }).click()
  await page.getByPlaceholder('0.00').fill('100')
  await page.getByRole('button', { name: 'Request payout', exact: true }).click()
  await expect(page.getByText("You don't have enough available balance for that payout.")).toBeVisible({
    timeout: 10_000,
  })
})
