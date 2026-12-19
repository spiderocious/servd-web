import { useState, useEffect } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { AuthTopBar } from '@ui/components/auth-top-bar'
import { OtpInput } from '@ui/components/otp-input'
import { ResendTimer } from '@ui/components/resend-timer'
import { Banner } from '@ui/components/banner'
import { Button } from '@ui/primitives/button'
import { ROUTES } from '@shared/constants/routes'
import { apiClient } from '@shared/services/api-client'
import { EP } from '@shared/constants/endpoints'
import { ApiError } from '@shared/types/api-error'
import { resolveError } from '@shared/api/codes'
import { useAuth } from '@shared/context/auth-context'
import { decodeAudience } from '@shared/types/auth'
import type { AuthTokens, AuthUser } from '@shared/types/auth'

const OTP_LENGTH = 6
// Real backend resend cooldown is a flat 30s, enforced server-side (otp.go) — resending sooner
// throws SV-AUTH-ERR-0100. Not returned by the API itself, so mirrored here as a constant rather
// than a mock-data fallback.
const RESEND_COOLDOWN_SECONDS = 30

type NavState = {
  email?: string
  from?: 'signup' | 'login'
  businessName?: string
  ownerName?: string
  restaurantType?: string
  cuisineType?: string
  branchState?: string
  branchLga?: string
}

/**
 * @figma-screen Onboarding · Log in · Enter code (OTP)
 * @figma-node   2135:437
 * @figma-url    https://www.figma.com/design/dsroCp3uKgv0ksHAbiB2en/Servd?node-id=2135-437
 * @figma-mobile 2137:408
 * @figma-verified 2026-12-18
 * @route /onboarding/enter-code
 * @figma-note Code matches the original OTP screen (2135:437). A newer redesign (2347:919 "Sign in
 *   · Check your email") exists in Figma, not yet implemented. Serves both signup and login OTP
 *   entry — posts /auth/signup vs /auth/login based on the `from` nav state (NOTE-19).
 */
export function EnterCodeScreen() {
  const navigate = useNavigate()
  const location = useLocation()
  const { login } = useAuth()
  const navState = location.state as NavState | null
  const email: string = navState?.email ?? 'your email'
  const from = navState?.from ?? 'login'
  // sign-up-screen.tsx's fields are keyed differently (fullName, not ownerName) — map back on the
  // way out so "Wrong email?" / the resend-timeout escape restore what the owner already typed.
  const signUpRestoreState = {
    fullName: navState?.ownerName,
    businessName: navState?.businessName,
    email: navState?.email,
    restaurantType: navState?.restaurantType,
    cuisineType: navState?.cuisineType,
  }

  const [otp, setOtp] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [secondsLeft, setSecondsLeft] = useState(RESEND_COOLDOWN_SECONDS)

  useEffect(() => {
    if (secondsLeft <= 0) return
    const id = setInterval(() => setSecondsLeft((s) => s - 1), 1000)
    return () => clearInterval(id)
  }, [secondsLeft])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (otp.length < OTP_LENGTH) {
      setError('Enter all 6 digits')
      return
    }
    setError('')
    setLoading(true)
    try {
      if (from === 'signup') {
        const result = await apiClient.post<{ tokens: AuthTokens; user: AuthUser }>(
          EP.AUTH_SIGNUP,
          {
            email,
            code: otp,
            businessName: navState?.businessName ?? '',
            ownerName: navState?.ownerName ?? '',
          },
          { skipAuth: true },
        )
        login(result.tokens, result.user)
        // Neither /auth/signup nor /owner/business/profile/branches accept these at account
        // creation — persist them via follow-up PATCHes now that the account exists. Both PATCH
        // endpoints require the full object, so each reads its current state back first.
        // Best-effort: a failure here shouldn't block onboarding, since the account and tokens are
        // already live.
        if (navState?.restaurantType || navState?.cuisineType) {
          try {
            const profile = await apiClient.get<{ name: string; timezone: string }>(EP.OWNER_BUSINESS_PROFILE)
            await apiClient.patch(EP.OWNER_BUSINESS_PROFILE, {
              name: profile.name,
              timezone: profile.timezone,
              type: navState.restaurantType,
              // FLAG-09: cuisine now has a home alongside type on the same PATCH.
              cuisine: navState.cuisineType,
            })
          } catch {
            // Non-fatal — see notice.md NOTE-03.
          }
        }
        if (navState?.branchState && navState?.branchLga) {
          try {
            const branch = await apiClient.get<{ name: string; address: string | null }>(
              EP.OWNER_BUSINESS_BRANCH(result.user.homeBranchId),
            )
            await apiClient.patch(EP.OWNER_BUSINESS_BRANCH(result.user.homeBranchId), {
              name: branch.name,
              address: branch.address ?? '',
              state: navState.branchState,
              lga: navState.branchLga,
            })
          } catch {
            // Non-fatal — see notice.md NOTE-03.
          }
        }
        navigate(ROUTES.ONBOARDING.PLAN_SELECTION.absPath)
      } else {
        const result = await apiClient.post<{ tokens: AuthTokens; user: AuthUser }>(
          EP.AUTH_LOGIN,
          { email, code: otp },
          { skipAuth: true },
        )
        login(result.tokens, result.user)
        const audience = decodeAudience(result.tokens.accessToken)
        if (audience === 'staff') {
          // Kitchen and Waiter are both `aud: "staff"` — route on the real `roleName`, not a
          // permission guess. GAP 1/4 gave Kitchen `take-orders`+`table-calls` too (a kitchen expo
          // takes/fires orders and rings a waiter), so a permission-set heuristic would now
          // misclassify Kitchen users. Any other staff role (Manager/Cashier/unassigned) lands on
          // the Waiter floor, same as before.
          navigate(
            result.user.roleName === 'Kitchen' ? ROUTES.KITCHEN.DISPLAY.absPath : ROUTES.WAITER.ORDERS.absPath,
          )
        } else {
          navigate(ROUTES.OWNER.DASHBOARD.absPath)
        }
      }
    } catch (err) {
      if (err instanceof ApiError) setError(resolveError(err).message)
      else setError('Something went wrong. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  async function handleResend() {
    setSecondsLeft(RESEND_COOLDOWN_SECONDS)
    setOtp('')
    setError('')
    try {
      // Resend re-initiates the same intent that started this flow — not the deprecated /auth/otp —
      // so a too-soon resend still gets the server's SV-AUTH-ERR-0100 cooldown rejection correctly.
      const endpoint = from === 'signup' ? EP.AUTH_SIGNUP : EP.AUTH_LOGIN
      await apiClient.post(endpoint, { email }, { skipAuth: true })
    } catch {
      // The cooldown UI already prevents rapid re-sends; a failure here just means try again later.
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
              Check your email
            </h1>
            <p className="text-[15px] leading-[22px] text-[var(--color-text-muted)]">
              We sent a 6-digit code to{' '}
              <span className="font-medium text-[var(--color-text-primary)]">{email}</span>.
              It expires in 10 minutes.
            </p>
          </div>

          {/* OTP cells */}
          <div className="flex flex-col gap-[6px]">
            <p className="text-[14px] leading-5 font-medium text-[var(--color-text-primary)]">
              Enter code
            </p>
            <OtpInput
              length={OTP_LENGTH}
              value={otp}
              onChange={(v) => { setOtp(v); setError('') }}
              error={error}
            />
            {error && (
              <p role="alert" className="text-[12px] leading-4 text-[var(--color-negative-fg)]">
                {error}
              </p>
            )}
          </div>

          {/* Log in button */}
          <Button type="submit" fullWidth loading={loading} disabled={otp.length < OTP_LENGTH}>
            Log in
          </Button>

          {/* Resend */}
          <ResendTimer secondsLeft={secondsLeft} onResend={handleResend} className="text-center" />

          {/* Post-countdown hint — generic by design: the backend returns an identical response
              whether or not the account exists (no enumeration), so this must never claim the
              account doesn't exist, only suggest it as one of two equally-possible reasons. */}
          {secondsLeft <= 0 && from === 'login' && (
            <Banner
              type="info"
              message="Didn't get a code? Check your spam folder, or this email might not have an account yet."
              linkLabel="Create one"
              onLinkClick={() => navigate(ROUTES.ONBOARDING.SIGN_UP.absPath)}
            />
          )}
          {secondsLeft <= 0 && from === 'signup' && (
            <Banner
              type="info"
              message="Didn't get a code? Check your spam folder, or go back and resend it."
              linkLabel="Back to sign up"
              onLinkClick={() => navigate(ROUTES.ONBOARDING.SIGN_UP.absPath, { state: signUpRestoreState })}
            />
          )}

          {/* Change email */}
          <p className="text-[14px] leading-5 text-[var(--color-text-muted)] text-center">
            Wrong email?{' '}
            <button
              type="button"
              onClick={() =>
                from === 'signup'
                  ? navigate(ROUTES.ONBOARDING.SIGN_UP.absPath, { state: signUpRestoreState })
                  : navigate(ROUTES.ONBOARDING.LOGIN.absPath)
              }
              className="text-[var(--color-brand-primary)] font-semibold hover:underline"
            >
              Change it
            </button>
          </p>
        </form>
      </main>
    </div>
  )
}
