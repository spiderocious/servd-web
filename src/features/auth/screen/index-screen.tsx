import { Navigate } from 'react-router-dom'
import { useAuth } from '@shared/context/auth-context'
import { ROUTES } from '@shared/constants/routes'
import { servdIconUrl, servdWordmarkUrl } from '@ui/assets/logos'

/**
 * The app's "/" — not a page anyone lands on and stays. AuthProvider already makes the real
 * GET /auth/me call on mount to restore a session (which fails closed if the refresh token is
 * expired/invalid, same as any other 401), so this screen only has to wait on `loading` and then
 * route off whatever that resolved to. Staff (Kitchen/Waiter) now have real dashboards too — see
 * product-gap.md #13 — routed the same way as enter-code-screen.tsx's post-login redirect.
 */
/**
 * @figma-screen Onboarding · App splash / session router
 * @figma-node   —
 * @figma-url    —
 * @figma-status no-design
 * @figma-verified 2026-12-18
 * @route /
 * @figma-note Infrastructure splash + redirect, not a designed screen. No Figma node exists for it
 *   anywhere in dsroCp3uKgv0ksHAbiB2en. Listed as a code-without-design gap in screen-map.md.
 */
export function IndexScreen() {
  const { user, audience, loading } = useAuth()

  if (loading) return <IndexSplash />

  if (user && audience === 'owner') {
    return <Navigate to={ROUTES.OWNER.DASHBOARD.absPath} replace />
  }
  if (user && audience === 'staff') {
    return (
      <Navigate
        to={user.roleName === 'Kitchen' ? ROUTES.KITCHEN.DISPLAY.absPath : ROUTES.WAITER.ORDERS.absPath}
        replace
      />
    )
  }

  return <Navigate to={ROUTES.ONBOARDING.LOGIN.absPath} replace />
}

function IndexSplash() {
  return (
    <div className="min-h-dvh flex items-center justify-center bg-[var(--color-page-bg)]">
      <div className="flex flex-col items-center gap-8">
        <div className="relative flex h-16 w-16 items-center justify-center rounded-[18px] bg-[var(--color-panel-bg)] shadow-[0_1px_2px_rgba(0,0,0,0.04),0_8px_24px_rgba(0,0,0,0.08)] ring-1 ring-[var(--color-border-subtle)]">
          <img
            src={servdIconUrl}
            alt=""
            className="h-9 w-9 animate-[splash-pulse_1.8s_ease-in-out_infinite]"
          />
        </div>

        <img src={servdWordmarkUrl} alt="Servd" className="h-[22px] w-auto opacity-90" />

        <div className="h-[3px] w-[120px] overflow-hidden rounded-full bg-[var(--color-border-subtle)]">
          <div className="h-full w-1/3 rounded-full bg-[var(--color-brand-primary)] animate-[splash-slide_1.4s_ease-in-out_infinite]" />
        </div>

        <span className="sr-only" role="status">
          Checking your session…
        </span>
      </div>

      <style>{`
        @keyframes splash-pulse {
          0%, 100% { opacity: 1; transform: scale(1); }
          50% { opacity: 0.6; transform: scale(0.92); }
        }
        @keyframes splash-slide {
          0% { transform: translateX(-120%); }
          100% { transform: translateX(320%); }
        }
        @media (prefers-reduced-motion: reduce) {
          .animate-\\[splash-pulse_1\\.8s_ease-in-out_infinite\\],
          .animate-\\[splash-slide_1\\.4s_ease-in-out_infinite\\] {
            animation: none;
          }
        }
      `}</style>
    </div>
  )
}
