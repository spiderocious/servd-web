import { test, expect } from '@playwright/test'
import { readOtpFromRedis } from './helpers/otp'

// One owner signup (1 /auth/* initiate) + one Manager-staff login (1 /auth/* initiate) + one
// Kitchen-staff login (1 /auth/* initiate) = 3 /auth/* calls total, same discipline as the other
// specs (FLAG-10: 5 req / 10 min per IP). Staff invites themselves (POST /owner/staff) aren't
// under that limit.
test.setTimeout(120_000)

function uniqueEmail(suffix: string): string {
  return `e2e-kitchen-${suffix}-${Date.now()}-${Math.floor(Math.random() * 10000)}@example.com`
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

async function inviteStaff(
  page: import('@playwright/test').Page,
  opts: { role: string; first: string; last: string; email: string },
) {
  await page.goto('/owner/settings/staff')
  await page.getByRole('button', { name: '+  Invite staff' }).click()
  await expect(page).toHaveURL(/\/owner\/settings\/staff\/invite/)
  await page.getByLabel('Role').selectOption({ label: opts.role })
  await page.getByLabel('First name').fill(opts.first)
  await page.getByLabel('Last name').fill(opts.last)
  await page.getByLabel('Email address').fill(opts.email)
  await page.getByRole('button', { name: 'Send invite' }).click()
  await expect(page).toHaveURL(/\/owner\/settings\/staff$/, { timeout: 10_000 })
  await expect(page.getByRole('row', { name: `${opts.first} ${opts.last}` })).toBeVisible()
}

test('Manager and Kitchen-role staff both run the real kitchen ticket board end to end', async ({
  page,
  context,
}) => {
  const ownerEmail = uniqueEmail('owner')

  // --- Owner setup: sign up, create a table (real QR token), publish a live menu item ---
  await page.goto('/onboarding/sign-up')
  await page.getByLabel('Full name').fill('E2E Kitchen Owner')
  await page.getByLabel('Business name').fill('E2E Kitchen Restaurant')
  await page.getByLabel('Email address').fill(ownerEmail)
  await page.getByLabel('Phone number').fill('08022223333')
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
  await page.getByPlaceholder('Area name').fill('Kitchen E2E Floor')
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
  await page.getByPlaceholder('Lunch menu').fill('E2E Kitchen Menu')
  await page.getByText('Enter manually').click()
  await expect(page.getByText('Add menu items')).toBeVisible()
  await page.getByPlaceholder('e.g. Catfish peppersoup').fill('E2E Kitchen Jollof')
  await page.getByRole('button', { name: 'Category' }).click()
  await page.getByPlaceholder('Search or create a category').fill('E2E Kitchen Mains')
  await page.getByText('Create "E2E Kitchen Mains"').click()
  await page.getByPlaceholder('0.00').fill('3500')
  await page.getByRole('button', { name: 'Publish to E2E Kitchen Menu' }).click()
  await expect(page).toHaveURL(/\/owner\/menu\/[0-9a-f-]+$/, { timeout: 10_000 })

  await sideNav.getByRole('link', { name: 'Menus' }).click()
  await expect(page.getByRole('heading', { name: 'Menus' })).toBeVisible({ timeout: 10_000 })
  await expect(page.getByText('E2E Kitchen Menu').first()).toBeVisible()
  await page.getByRole('switch').first().click()

  // Invite a Manager (take-orders + table-calls + mark-served + collect-payments + print-bills +
  // sold-out) and a Kitchen-role staff member. GAP 1/4 gave Kitchen take-orders + table-calls too
  // (a kitchen expo takes/fires orders and rings a waiter), so both can run the real ticket board
  // now — there's no more permission gap between them for this screen.
  const managerEmail = uniqueEmail('manager')
  const kitchenEmail = uniqueEmail('kitchen')
  await inviteStaff(page, { role: 'Manager', first: 'E2E', last: 'Manager', email: managerEmail })
  // GAP 12 is fixed: POST /owner/staff now defaults homeBranchId to the business's one branch when
  // the invite omits it, so no DB-poke is needed before either staff login below.
  await inviteStaff(page, { role: 'Kitchen', first: 'E2E', last: 'Kitchen', email: kitchenEmail })

  // --- Guest: place a real order against the table, as a fresh unauthenticated context ---
  const guestPage = await context.newPage()
  await guestPage.goto(`/t/${tableToken}`)
  await expect(guestPage).toHaveURL(new RegExp(`/customer/menu/${tableToken}$`), { timeout: 10_000 })
  await expect(guestPage.getByText('E2E Kitchen Jollof').first()).toBeVisible({ timeout: 10_000 })
  await guestPage.getByRole('button', { name: 'View E2E Kitchen Jollof' }).click()
  const addToCart = guestPage.getByRole('button', { name: 'Add to cart' })
  await expect(addToCart).toBeEnabled()
  await addToCart.click()
  await expect(guestPage.getByText('1 order added').first()).toBeVisible({ timeout: 10_000 })
  await guestPage.getByRole('button', { name: 'Checkout' }).first().click()
  await expect(guestPage.getByText('Your basket')).toBeVisible()
  await guestPage.getByRole('button', { name: 'Send order' }).click()
  await expect(guestPage.getByText('Order sent to the kitchen')).toBeVisible({ timeout: 10_000 })
  await guestPage.close()

  // --- Manager: log in via real OTP, then drive the real kitchen ticket board ---
  const managerPage = await context.newPage()
  await managerPage.goto('/onboarding/login')
  await managerPage.getByLabel('Email address').fill(managerEmail)
  await managerPage.getByRole('button', { name: 'Send code' }).click()
  await expect(managerPage).toHaveURL(/\/onboarding\/enter-code/, { timeout: 10_000 })
  const managerCode = readOtpFromRedis(managerEmail)
  await enterOtp(managerPage, managerCode)
  await managerPage.getByRole('button', { name: 'Log in' }).click()

  // Manager's roleName isn't "Kitchen", so enter-code-screen's routing lands it on
  // /waiter/orders — navigate to the kitchen board explicitly to exercise it as a manager would.
  await expect(managerPage).toHaveURL(/\/waiter\/orders/, { timeout: 10_000 })
  await managerPage.goto('/kitchen/display')

  await expect(managerPage.getByText('E2E Kitchen Jollof').first()).toBeVisible({ timeout: 15_000 })

  // New -> Preparing -> Ready via the real ticket actions.
  await managerPage.getByRole('button', { name: 'Start cooking' }).first().click()
  await expect(managerPage.getByRole('button', { name: 'Mark ready' }).first()).toBeVisible({ timeout: 10_000 })
  await managerPage.getByRole('button', { name: 'Mark ready' }).first().click()
  await expect(managerPage.getByText('Waiting for pickup').first()).toBeVisible({ timeout: 10_000 })
  await managerPage.close()

  // --- Kitchen-role staff: log in, confirm GAP 1/4 (Kitchen now has take-orders + table-calls) by
  // seeing the real ticket board succeed instead of the old documented 403. ---
  const kitchenPage = await context.newPage()
  await kitchenPage.goto('/onboarding/login')
  await kitchenPage.getByLabel('Email address').fill(kitchenEmail)
  await kitchenPage.getByRole('button', { name: 'Send code' }).click()
  await expect(kitchenPage).toHaveURL(/\/onboarding\/enter-code/, { timeout: 10_000 })
  const kitchenCode = readOtpFromRedis(kitchenEmail)
  await enterOtp(kitchenPage, kitchenCode)
  await kitchenPage.getByRole('button', { name: 'Log in' }).click()

  // Kitchen's roleName routes it straight to /kitchen/display.
  await expect(kitchenPage).toHaveURL(/\/kitchen\/display/, { timeout: 10_000 })
  // GAP 1/4 fixed: the seeded Kitchen role now has take-orders + table-calls, so the real
  // GET /staff/branches/:id/{orders,tickets} calls succeed — the ticket the manager already
  // marked ready is visible, not hidden behind a 403 toast.
  await expect(kitchenPage.getByText('E2E Kitchen Jollof').first()).toBeVisible({ timeout: 10_000 })
  await expect(kitchenPage.getByRole('alert')).not.toBeVisible()
})
