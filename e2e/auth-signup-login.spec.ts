import { test, expect } from '@playwright/test'
import { readOtpFromRedis, OTP_RESEND_COOLDOWN_MS } from './helpers/otp'

// Both tests here wait out a real 30s per-email OTP resend cooldown once — see helpers/otp.ts.
// The whole file is also kept to exactly 4 total /auth/* calls (2 per test) — see FLAG-10: the
// per-IP auth rate limit (5 req / 10 min) covers every /auth/* route, so this suite runs the two
// tests back-to-back by having test 2 log into the SAME account test 1 just created rather than
// seeding a second one, instead of each test owning an independent account.
test.setTimeout(90_000)
test.describe.configure({ mode: 'serial' })

function uniqueEmail(): string {
  return `e2e-${Date.now()}-${Math.floor(Math.random() * 10000)}@example.com`
}

let signedUpEmail: string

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

test('fresh sign-up completes real backend OTP flow and lands on the owner dashboard', async ({ page }) => {
  const email = uniqueEmail()
  signedUpEmail = email

  await page.goto('/onboarding/sign-up')
  await page.getByLabel('Full name').fill('E2E Owner')
  await page.getByLabel('Business name').fill('E2E Restaurant')
  await page.getByLabel('Email address').fill(email)
  await page.getByLabel('Phone number').fill('08011112222')
  await page.getByLabel('Restaurant type').selectOption({ index: 1 })
  // Lagos specifically: the sign-up mock's lgaByState only has entries for Lagos/FCT-Abuja/Rivers
  // (see notice.md) — most other states, including the alphabetically-first "Abia" (what index: 1
  // used to select here), cascade to an empty, disabled LGA select and hang this test.
  await page.getByLabel('State').selectOption('Lagos')
  await page.getByLabel('LGA').selectOption({ index: 1 })
  await page.getByRole('button', { name: 'Continue' }).click()

  // The screen's own "Continue" click is the signup flow's one and only /auth/otp call for this
  // email — never issue a second one here, it would just burn into the shared per-IP budget.
  await expect(page).toHaveURL(/\/onboarding\/enter-code/)
  await expect(page.getByText(email)).toBeVisible()

  const code = readOtpFromRedis(email)
  await enterOtp(page, code)
  await page.getByRole('button', { name: 'Log in' }).click()

  await expect(page).toHaveURL(/\/onboarding\/plan/, { timeout: 10_000 })
  await expect(page.getByText('Choose the right plan for your restaurant')).toBeVisible()
})

test('returning user logs in via real backend OTP and lands on the owner dashboard', async ({ page }) => {
  // Reuses the account the signup test above just created — see the file-level comment on why
  // this test doesn't seed its own account.
  const email = signedUpEmail

  // Wait out the real 30s per-email resend cooldown left over from the signup test's own
  // /auth/otp call, rather than retry-looping — every retry would cost another slot of the
  // shared per-IP budget (flagged.md FLAG-10).
  await page.waitForTimeout(OTP_RESEND_COOLDOWN_MS)

  await page.goto('/onboarding/login')
  await page.getByLabel('Email address').fill(email)
  await page.getByRole('button', { name: 'Send code' }).click()

  await expect(page).toHaveURL(/\/onboarding\/enter-code/, { timeout: 10_000 })

  const loginCode = readOtpFromRedis(email)
  await enterOtp(page, loginCode)
  await page.getByRole('button', { name: 'Log in' }).click()

  await expect(page).toHaveURL(/\/owner/, { timeout: 10_000 })

  // Session persistence: reload the page (a full browser reload, not a client-side route change)
  // and confirm it stays authenticated rather than bouncing back to login. This exercises the
  // access-token-is-in-memory-only path: on reload there's no access token, so AuthProvider's
  // mount effect must restore the session via the persisted refresh token (GET /auth/me, 401,
  // then api-client's refresh-and-retry). A prior bug here (doRefresh() reading the wrong field
  // out of POST /auth/refresh's envelope) silently broke this exact path without failing any
  // other test, since every other test keeps the access token alive in memory the whole time.
  await page.reload()
  await expect(page).toHaveURL(/\/owner/, { timeout: 10_000 })
})
