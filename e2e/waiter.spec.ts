import { test, expect } from '@playwright/test'
import { readOtpFromRedis } from './helpers/otp'
import { openTableSessionForBusiness } from './helpers/db'

// One owner signup + one Waiter-staff login = 2 /auth/* calls total (FLAG-10 discipline, same as
// the other specs). The staff invite itself (POST /owner/staff) isn't under that limit.
test.setTimeout(120_000)

function uniqueEmail(suffix: string): string {
  return `e2e-waiter-${suffix}-${Date.now()}-${Math.floor(Math.random() * 10000)}@example.com`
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

test('a Waiter-role login runs the real Orders board and shows honest real-data states on Calls/Tables/Me', async ({
  page,
  context,
}) => {
  const ownerEmail = uniqueEmail('owner')

  // --- Owner setup: sign up, create a table (real QR token), publish a live menu item ---
  await page.goto('/onboarding/sign-up')
  await page.getByLabel('Full name').fill('E2E Waiter Owner')
  await page.getByLabel('Business name').fill('E2E Waiter Restaurant')
  await page.getByLabel('Email address').fill(ownerEmail)
  await page.getByLabel('Phone number').fill('08033334444')
  await page.getByLabel('Restaurant type').selectOption({ index: 1 })
  await page.getByLabel('State').selectOption('Lagos')
  await page.getByLabel('LGA').selectOption({ index: 1 })
  await page.getByRole('button', { name: 'Continue' }).click()

  await expect(page).toHaveURL(/\/onboarding\/enter-code/)
  const ownerCode = readOtpFromRedis(ownerEmail)
  await enterOtp(page, ownerCode)
  await page.getByRole('button', { name: 'Log in' }).click()
  await expect(page).toHaveURL(/\/onboarding\/plan/, { timeout: 10_000 })

  // Table + QR token
  await page.goto('/owner/tables')
  await expect(page.getByRole('button', { name: 'New table' })).toBeVisible({ timeout: 15_000 })
  await page.getByRole('button', { name: 'New table' }).click()
  await expect(page.getByText('Step 1 of 3')).toBeVisible()
  await page.getByRole('button', { name: 'Select an area' }).click()
  await page.getByRole('button', { name: 'Add a new area' }).click()
  await page.getByPlaceholder('Area name').fill('Waiter E2E Floor')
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
  await page.getByPlaceholder('Lunch menu').fill('E2E Waiter Menu')
  await page.getByText('Enter manually').click()
  await expect(page.getByText('Add menu items')).toBeVisible()
  await page.getByPlaceholder('e.g. Catfish peppersoup').fill('E2E Waiter Jollof')
  await page.getByRole('button', { name: 'Category' }).click()
  await page.getByPlaceholder('Search or create a category').fill('E2E Waiter Mains')
  await page.getByText('Create "E2E Waiter Mains"').click()
  await page.getByPlaceholder('0.00').fill('3000')
  await page.getByRole('button', { name: 'Publish to E2E Waiter Menu' }).click()
  await expect(page).toHaveURL(/\/owner\/menu\/[0-9a-f-]+$/, { timeout: 10_000 })

  await sideNav.getByRole('link', { name: 'Menus' }).click()
  await expect(page.getByRole('heading', { name: 'Menus' })).toBeVisible({ timeout: 10_000 })
  await expect(page.getByText('E2E Waiter Menu').first()).toBeVisible()
  await page.getByRole('switch').first().click()

  // Invite a Waiter-role staff member via the real UI (POST /owner/staff isn't under the
  // /auth/* rate limit).
  const waiterEmail = uniqueEmail('waiter')
  await page.goto('/owner/settings/staff')
  await page.getByRole('button', { name: '+  Invite staff' }).click()
  await expect(page).toHaveURL(/\/owner\/settings\/staff\/invite/)
  await page.getByLabel('Role').selectOption({ label: 'Waiter' })
  await page.getByLabel('First name').fill('E2E')
  await page.getByLabel('Last name').fill('Waiter')
  await page.getByLabel('Email address').fill(waiterEmail)
  await page.getByRole('button', { name: 'Send invite' }).click()
  await expect(page).toHaveURL(/\/owner\/settings\/staff$/, { timeout: 10_000 })
  await expect(page.getByRole('row', { name: 'E2E Waiter' })).toBeVisible()

  // GAP 12 is fixed: POST /owner/staff now defaults homeBranchId to the business's one branch when
  // the invite omits it, so no DB-poke is needed before the Waiter below logs in.

  // No product screen can open a table session yet (new gap, flagged-kitchen.md) — the owner has
  // no "seat this table" action and a bare guest order never opens one itself. Stand in for that
  // missing action here so a real occupied-table row exists for the real GAP-9 floor plan below.
  openTableSessionForBusiness('E2E Waiter Restaurant')

  // --- Guest: place a real order against the table, as a fresh unauthenticated context ---
  const guestPage = await context.newPage()
  await guestPage.goto(`/t/${tableToken}`)
  await expect(guestPage).toHaveURL(new RegExp(`/customer/menu/${tableToken}$`), { timeout: 10_000 })
  await expect(guestPage.getByText('E2E Waiter Jollof').first()).toBeVisible({ timeout: 10_000 })
  await guestPage.getByRole('button', { name: 'View E2E Waiter Jollof' }).click()
  const addToCart = guestPage.getByRole('button', { name: 'Add to cart' })
  await expect(addToCart).toBeEnabled()
  await addToCart.click()
  await expect(guestPage.getByText('1 order added').first()).toBeVisible({ timeout: 10_000 })
  await guestPage.getByRole('button', { name: 'Checkout' }).first().click()
  await expect(guestPage.getByText('Your basket')).toBeVisible()
  await guestPage.getByRole('button', { name: 'Send order' }).click()
  await expect(guestPage.getByText('Order sent to the kitchen')).toBeVisible({ timeout: 10_000 })
  await guestPage.close()

  // --- Waiter: log in via real OTP, lands on /waiter/orders per enter-code-screen's permission
  // heuristic (take-orders + table-calls, no owner-only perms). ---
  const waiterPage = await context.newPage()
  await waiterPage.goto('/onboarding/login')
  await waiterPage.getByLabel('Email address').fill(waiterEmail)
  await waiterPage.getByRole('button', { name: 'Send code' }).click()
  await expect(waiterPage).toHaveURL(/\/onboarding\/enter-code/, { timeout: 10_000 })
  const waiterCode = readOtpFromRedis(waiterEmail)
  await enterOtp(waiterPage, waiterCode)
  await waiterPage.getByRole('button', { name: 'Log in' }).click()
  await expect(waiterPage).toHaveURL(/\/waiter\/orders/, { timeout: 10_000 })

  // Orders: the guest's order is real, placed via take-orders-gated GET /staff/branches/:id/orders
  // (Waiter has take-orders). Default filter is "Ready to serve"; switch to "In kitchen" since the
  // order hasn't been started yet.
  await expect(waiterPage.getByRole('heading', { name: 'Orders' })).toBeVisible({ timeout: 10_000 })
  await waiterPage.getByRole('tab', { name: /In kitchen/ }).click()
  await expect(waiterPage.getByText('E2E Waiter Jollof')).toBeVisible({ timeout: 10_000 })

  // Calls: real GET /staff/branches/:id/calls, gated table-calls (Waiter has it) — no calls exist
  // yet for this fresh business, so the real honest empty state renders.
  await waiterPage.goto('/waiter/calls')
  await expect(waiterPage.getByRole('heading', { name: 'Calls' })).toBeVisible({ timeout: 10_000 })
  await expect(waiterPage.getByText('No one is waiting. New calls show up here.')).toBeVisible({ timeout: 10_000 })

  // Tables: GAP 9 is fixed — GET /staff/branches/:id/floor returns a real occupied-table row for
  // the guest's order (opened when the order was placed), with a real label from GAP 3's
  // GET /staff/branches/:id/tables. Open it and claim it via the real assign action.
  await waiterPage.goto('/waiter/tables')
  await expect(waiterPage.getByRole('heading', { name: 'Tables', exact: true })).toBeVisible({ timeout: 10_000 })
  const openTable = waiterPage.getByRole('button', { name: /Active order/ }).first()
  await expect(openTable).toBeVisible({ timeout: 10_000 })
  await openTable.click()
  const detail = waiterPage.getByRole('complementary', { name: /detail$/ })
  await expect(detail.getByText('Guests seated')).toBeVisible({ timeout: 10_000 })
  // The owner picker renders (even with no colleagues yet on shift, since this waiter is alone).
  await expect(detail.getByText('Owned by')).toBeVisible()

  // Me: fresh staff member has no shift yet — real GET /staff/shift returns no current shift, so
  // the honest "not on shift" state renders. Start it via the real POST /staff/shift/start.
  await waiterPage.goto('/waiter/me')
  await expect(waiterPage.getByText("You're not on shift yet.")).toBeVisible({ timeout: 10_000 })
  await waiterPage.getByRole('button', { name: 'Start your shift' }).click()
  await expect(waiterPage.getByRole('radio', { name: 'Taking calls' })).toBeVisible({ timeout: 10_000 })
  await expect(waiterPage.getByRole('radio', { name: 'Taking calls', checked: true })).toBeVisible()

  // Break: GAP 10/11 are fixed — the break dialog now offers a real minutes picker and a
  // (possibly-empty, since this waiter is alone on shift) real colleague picker instead of an
  // honest "not tracked" note. Starting a 15-min break should render a countdown, not a plain
  // count-up.
  await waiterPage.getByRole('radio', { name: 'On break' }).click()
  await expect(waiterPage.getByText('Take a break')).toBeVisible({ timeout: 10_000 })
  await expect(waiterPage.getByRole('radio', { name: '15 min' })).toBeVisible()
  await waiterPage.getByRole('button', { name: 'Start break' }).click()
  await expect(waiterPage.getByText(/min left of your break/)).toBeVisible({ timeout: 10_000 })
  await waiterPage.getByRole('button', { name: 'I’m back, take calls' }).click()
  await expect(waiterPage.getByRole('radio', { name: 'Taking calls', checked: true })).toBeVisible({ timeout: 10_000 })
})
