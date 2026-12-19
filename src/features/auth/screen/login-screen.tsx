import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AuthTopBar } from '@ui/components/auth-top-bar'
import { FormField } from '@ui/components/form-field'
import { Input } from '@ui/primitives/input'
import { Button } from '@ui/primitives/button'
import { ROUTES } from '@shared/constants/routes'
import { apiClient } from '@shared/services/api-client'
import { EP } from '@shared/constants/endpoints'
import { ApiError } from '@shared/types/api-error'
import { resolveError } from '@shared/api/codes'
import type { ChallengeView } from '@shared/types/auth'

// POST /auth/login only accepts an email address — there is no phone/WhatsApp OTP delivery on the
// backend, so the phone-login toggle that used to be here was dropped rather than wired to
// something that doesn't exist. See flagged.md (open question carried from PLAN.md).
//
// Calling with just {email} *initiates* the auth-method challenge (today always OTP — see
// ChallengeView) rather than sending a code via the old standalone /auth/otp primitive. The server
// decides whether to actually send an email (a login for an unknown address gets the identical
// response but no email), so this UI never learns whether the account exists — see
// flagged-resolved.md "AUTH FLOW CHANGE".
/**
 * @figma-screen Onboarding · Log in
 * @figma-node   2135:271
 * @figma-url    https://www.figma.com/design/dsroCp3uKgv0ksHAbiB2en/Servd?node-id=2135-271
 * @figma-mobile 2137:346
 * @figma-verified 2026-12-18
 * @route /onboarding/login
 * @figma-note Code matches the ORIGINAL login (2135:271, "Welcome back" + Email/Phone toggle).
 *   Diverges: the phone toggle is dropped — email-only OTP, no SMS/WhatsApp backend (NOTE-04;
 *   phone variant 2135:352 / mobile 2137:374). A newer sign-in REDESIGN (2347:692 "What's your
 *   email?") exists in Figma but is NOT yet implemented here — design drift.
 */
export function LoginScreen() {
  const navigate = useNavigate()
  const [value, setValue] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  function validate(): boolean {
    if (!value.trim()) {
      setError('Email is required')
      return false
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
      setError('Enter a valid email address')
      return false
    }
    return true
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!validate()) return
    setLoading(true)
    try {
      const challenge = await apiClient.post<ChallengeView>(EP.AUTH_LOGIN, { email: value }, { skipAuth: true })
      // Today `challenge` is always "otp" — every other value is a future method (password/passkey/
      // trusted-device skip) this screen doesn't render yet. Fall back to the OTP screen either way
      // so an unhandled future value doesn't strand the user with no next step.
      if (challenge.challenge !== 'otp') {
        console.warn(`[auth] unhandled login challenge type: ${challenge.challenge}`)
      }
      navigate(ROUTES.ONBOARDING.ENTER_CODE.absPath, { state: { email: value, from: 'login' } })
    } catch (err) {
      if (err instanceof ApiError) setError(resolveError(err).message)
      else setError('Something went wrong. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex flex-col bg-[var(--color-panel-bg)]">
      <AuthTopBar
        onLoginOrSignup={() => navigate(ROUTES.ONBOARDING.SIGN_UP.absPath)}
        loginLabel="Sign up"
        className="sticky top-0 z-10 px-[16px] md:px-[78px]"
      />

      <main className="flex-1 flex justify-center pt-[48px] pb-[64px] px-[16px]">
        <form
          onSubmit={handleSubmit}
          noValidate
          className="w-full max-w-[440px] flex flex-col gap-[20px]"
        >
          {/* Title */}
          <div className="flex flex-col gap-[6px]">
            <h1 className="text-[26px] md:text-[30px] leading-[32px] md:leading-[38px] font-medium text-[var(--color-text-primary)] tracking-[-0.6px]">
              Welcome back
            </h1>
            <p className="text-[15px] leading-[22px] text-[var(--color-text-muted)]">
              Log in to manage orders, tables and staff. We&apos;ll send you a one-time code, no password needed.
            </p>
          </div>

          {/* Input */}
          <FormField label="Email address" htmlFor="email" error={error}>
            <Input
              id="email"
              type="email"
              placeholder="adaeze@restaurant.com"
              value={value}
              onChange={(e) => { setValue(e.target.value); setError('') }}
              error={error}
              autoComplete="email"
              autoFocus
            />
          </FormField>

          {/* CTA */}
          <Button type="submit" fullWidth loading={loading}>
            Send code
          </Button>

          {/* Sign up link */}
          <p className="text-[14px] leading-5 text-[var(--color-text-muted)] text-center">
            New to Servd?{' '}
            <button
              type="button"
              onClick={() => navigate(ROUTES.ONBOARDING.SIGN_UP.absPath)}
              className="text-[var(--color-brand-primary)] font-semibold hover:underline"
            >
              Create an account
            </button>
          </p>
        </form>
      </main>
    </div>
  )
}
