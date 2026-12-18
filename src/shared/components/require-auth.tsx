import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '@shared/context/auth-context'
import { ROUTES } from '@shared/constants/routes'
import type { AuthAudience } from '@shared/types/auth'

/**
 * Gates a route subtree on being signed in, and optionally on a specific audience. This is a UX
 * convenience only — the real gate is always server-side (SV-AUTHZ-ERR-0001 on a wrong-audience
 * request); a client-side check here just avoids flashing a screen the server will reject.
 */
export function RequireAuth({
  audience,
  redirectTo,
}: {
  /** If set, only this audience may pass; anyone else (including signed-out) is redirected. */
  audience?: AuthAudience
  /** Where to send a rejected visitor. Defaults to the owner/staff onboarding login. */
  redirectTo?: string
}) {
  const { user, audience: currentAudience, loading } = useAuth()
  const location = useLocation()

  if (loading) return null

  const signedIn = !!user
  const audienceOk = !audience || currentAudience === audience

  if (!signedIn || !audienceOk) {
    const fallback = redirectTo ?? ROUTES.ONBOARDING.LOGIN.absPath
    return <Navigate to={fallback} state={{ from: location.pathname }} replace />
  }

  return <Outlet />
}
