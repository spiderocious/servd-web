import { useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { Show } from 'meemaw'
import { AuthTopBar } from '@ui/components/auth-top-bar'
import { FormField } from '@ui/components/form-field'
import { Input } from '@ui/primitives/input'
import { Select } from '@ui/primitives/select'
import { Button } from '@ui/primitives/button'
import { ROUTES } from '@shared/constants/routes'
import { apiClient } from '@shared/services/api-client'
import { EP } from '@shared/constants/endpoints'
import { ApiError } from '@shared/types/api-error'
import { resolveError } from '@shared/api/codes'
import { useToast } from '@shared/context/toast-context'
import signUpMock from '../mocks/sign-up.json'
import statesAndLgas from '../mocks/states-and-lgas.json'
import type { ChallengeView } from '@shared/types/auth'

// POST /auth/signup is two-phase: {email} alone *initiates* the challenge (sends the code — see
// ChallengeView; a signup email is always new, so there's nothing to leak, unlike login); the
// later verify/create call with {email, code, businessName, ownerName} is unchanged and still only
// accepts those fields — confirmed live against the local backend. `restaurantType`/`cuisineType`
// have a home via a follow-up PATCH /owner/business/profile { type, cuisine } (FLAG-09's resolution
// added `cuisine` alongside the existing `type`); `state`/`lga` have a home on the business's default
// branch via PATCH /owner/business/branches/:branchId, confirmed live — see flagged.md FLAG-09.
//
// `state`/`lga` hold states-and-lgas.json codes (e.g. "SERVD-LA-025", "SERVD-LA-025-LG011") while the
// user picks, so an LGA name that repeats across states (there are two "Surulere"s) stays
// unambiguous — resolved back to plain names right before the PATCH, since that's the wire shape the
// backend branch endpoint expects (see handleSubmit below).
type SignUpFields = {
  fullName: string
  businessName: string
  email: string
  phone: string
  restaurantType: string
  cuisineType: string
  state: string
  lga: string
}

type FieldErrors = Partial<Record<keyof SignUpFields, string>>

// Carried back from enter-code-screen.tsx's "Wrong email? Change it" / resend-timeout escape —
// state/lga there are resolved to plain names (the branch PATCH's wire shape), not the
// SERVD-xx-xxx codes this form's selects key on, so only the directly-reusable fields round-trip.
type RestoredFields = {
  fullName?: string
  businessName?: string
  email?: string
  restaurantType?: string
  cuisineType?: string
}

function validate(fields: SignUpFields): FieldErrors {
  const errors: FieldErrors = {}
  if (!fields.fullName.trim()) errors.fullName = 'Full name is required'
  if (!fields.businessName.trim()) errors.businessName = 'Business name is required'
  if (!fields.email.trim()) errors.email = 'Email is required'
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(fields.email)) errors.email = 'Enter a valid email'
  if (!fields.phone.trim()) errors.phone = 'Phone number is required'
  if (!fields.restaurantType) errors.restaurantType = 'Select a restaurant type'
  if (!fields.state) errors.state = 'Select a state'
  if (!fields.lga) errors.lga = 'Select an LGA'
  return errors
}

/**
 * @figma-screen Onboarding · Sign up
 * @figma-node   2132:29923
 * @figma-url    https://www.figma.com/design/dsroCp3uKgv0ksHAbiB2en/Servd?node-id=2132-29923
 * @figma-mobile 2137:277
 * @figma-verified 2026-12-18
 * @route /onboarding/sign-up
 * @figma-note Figma frame mislabeled "Onboarding: Self Serve - Sign in". A newer "Hotels and
 *   resorts" sign-up variant (2327:363) exists in Figma, not implemented. The "What do you mostly
 *   serve" (cuisine) field has a backend home via PATCH /owner/business/profile { cuisine } (FLAG-09).
 */
export function SignUpScreen() {
  const navigate = useNavigate()
  const location = useLocation()
  const { toast } = useToast()
  const restored = location.state as RestoredFields | null
  const [fields, setFields] = useState<SignUpFields>({
    fullName: restored?.fullName ?? '',
    businessName: restored?.businessName ?? '',
    email: restored?.email ?? '',
    phone: '',
    restaurantType: restored?.restaurantType ?? '',
    cuisineType: restored?.cuisineType ?? '',
    state: '',
    lga: '',
  })
  const [errors, setErrors] = useState<FieldErrors>({})
  const [loading, setLoading] = useState(false)

  function set(key: keyof SignUpFields) {
    return (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
      const val = e.target.value
      setFields((f) => ({ ...f, [key]: val, ...(key === 'state' ? { lga: '' } : {}) }))
      if (errors[key]) setErrors((err) => ({ ...err, [key]: undefined }))
    }
  }

  const selectedState = statesAndLgas.states.find((s) => s.code === fields.state)
  const lgaOptions = selectedState?.lgas ?? []

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    const errs = validate(fields)
    if (Object.keys(errs).length > 0) {
      setErrors(errs)
      return
    }
    setLoading(true)
    try {
      const challenge = await apiClient.post<ChallengeView>(EP.AUTH_SIGNUP, { email: fields.email }, { skipAuth: true })
      if (challenge.challenge !== 'otp') {
        console.warn(`[auth] unhandled signup challenge type: ${challenge.challenge}`)
      }
      const stateName = selectedState?.name ?? fields.state
      const lgaName = lgaOptions.find((l) => l.code === fields.lga)?.name ?? fields.lga
      navigate(ROUTES.ONBOARDING.ENTER_CODE.absPath, {
        state: {
          email: fields.email,
          from: 'signup',
          businessName: fields.businessName,
          ownerName: fields.fullName,
          restaurantType: fields.restaurantType,
          cuisineType: fields.cuisineType,
          branchState: stateName,
          branchLga: lgaName,
        },
      })
    } catch (err) {
      if (err instanceof ApiError) toast(resolveError(err).message, 'error')
      else toast('Something went wrong. Please try again.', 'error')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex flex-col bg-[var(--color-panel-bg)]">
      <AuthTopBar
        onLoginOrSignup={() => navigate(ROUTES.ONBOARDING.LOGIN.absPath)}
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
              Create your account
            </h1>
            <p className="text-[15px] leading-[22px] text-[var(--color-text-muted)]">
              Guests order and pay from a QR code at their table. You see every order, call and naira in one place.
            </p>
          </div>

          {/* Full name */}
          <FormField label="Full name" htmlFor="fullName" error={errors.fullName}>
            <Input
              id="fullName"
              placeholder="Adaeze Okonkwo"
              value={fields.fullName}
              onChange={set('fullName')}
              error={errors.fullName}
              autoComplete="name"
            />
          </FormField>

          {/* Business name */}
          <FormField label="Business name" htmlFor="businessName" error={errors.businessName}>
            <Input
              id="businessName"
              placeholder="The Peppersoup Villa"
              value={fields.businessName}
              onChange={set('businessName')}
              error={errors.businessName}
            />
          </FormField>

          {/* Email */}
          <FormField label="Email address" htmlFor="email" error={errors.email}>
            <Input
              id="email"
              type="email"
              placeholder="adaeze@peppersoupvilla.ng"
              value={fields.email}
              onChange={set('email')}
              error={errors.email}
              autoComplete="email"
            />
          </FormField>

          {/* Phone */}
          <FormField label="Phone number" htmlFor="phone" error={errors.phone}>
            <div className="relative flex items-center">
              <div className="absolute left-0 h-full flex items-center pl-[12px] pr-[10px] border-r border-[var(--color-border-subtle)] pointer-events-none">
                <span className="text-[14px] leading-5 text-[var(--color-text-primary)] whitespace-nowrap">
                  🇳🇬 +234
                </span>
              </div>
              <input
                id="phone"
                type="tel"
                inputMode="numeric"
                placeholder="803 412 7756"
                value={fields.phone}
                onChange={set('phone')}
                autoComplete="tel"
                aria-invalid={errors.phone ? true : undefined}
                className="w-full h-10 pl-[88px] pr-3 rounded-input bg-[var(--color-panel-bg)] border border-[var(--color-border-subtle)] text-[var(--color-text-primary)] text-[14px] leading-5 placeholder:text-[var(--color-text-muted)] transition-colors outline-none focus:border-[var(--color-border-focus)] focus:ring-1 focus:ring-[var(--color-border-focus)]"
              />
            </div>
            <Show when={!!errors.phone}>
              <p role="alert" className="text-[12px] leading-4 text-[var(--color-negative-fg)] mt-1">
                {errors.phone}
              </p>
            </Show>
          </FormField>

          {/* Restaurant type */}
          <FormField label="Restaurant type" htmlFor="restaurantType" error={errors.restaurantType}>
            <Select
              id="restaurantType"
              value={fields.restaurantType}
              onChange={set('restaurantType')}
              placeholder="Select type"
              error={errors.restaurantType}
            >
              {signUpMock.restaurantTypes.map((t) => (
                <option key={t} value={t}>{t}</option>
              ))}
            </Select>
          </FormField>

          {/* Cuisine (optional — no required-field marker, unlike the fields above) */}
          <FormField label="Cuisine" htmlFor="cuisineType">
            <Select
              id="cuisineType"
              value={fields.cuisineType}
              onChange={set('cuisineType')}
              placeholder="Select cuisine"
            >
              {signUpMock.cuisineTypes.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </Select>
          </FormField>

          {/* State + LGA */}
          <div className="flex gap-[12px]">
            <FormField label="State" htmlFor="state" error={errors.state} className="flex-1">
              <Select
                id="state"
                value={fields.state}
                onChange={set('state')}
                placeholder="State"
                error={errors.state}
              >
                {statesAndLgas.states.map((s) => (
                  <option key={s.code} value={s.code}>{s.name}</option>
                ))}
              </Select>
            </FormField>
            <FormField label="LGA" htmlFor="lga" error={errors.lga} className="flex-1">
              <Select
                id="lga"
                value={fields.lga}
                onChange={set('lga')}
                placeholder="LGA"
                error={errors.lga}
                disabled={!fields.state || lgaOptions.length === 0}
              >
                {lgaOptions.map((l) => (
                  <option key={l.code} value={l.code}>{l.name}</option>
                ))}
              </Select>
            </FormField>
          </div>

          {/* Submit */}
          <Button type="submit" fullWidth loading={loading} className="mt-[4px]">
            Continue
          </Button>

          {/* Terms */}
          <p className="text-[12px] leading-4 text-[var(--color-text-muted)] text-center">
            By continuing you agree to Servd's{' '}
            <a href="#" className="text-[var(--color-brand-primary)] hover:underline">Terms</a>
            {' '}and{' '}
            <a href="#" className="text-[var(--color-brand-primary)] hover:underline">Privacy Policy</a>.
          </p>
        </form>
      </main>
    </div>
  )
}
