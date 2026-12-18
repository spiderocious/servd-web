/** Mirrors the real `user` shape returned by POST /auth/signup, POST /auth/login and GET /auth/me
 * (confirmed live against the local backend — all three return the identical shape). */
export interface AuthUser {
  id: string
  businessId: string
  name: string
  email: string
  phone: string | null
  status: string
  roleId: string
  permissions: string[]
  homeBranchId: string
  createdAt: string
}

export type AuthAudience = 'owner' | 'staff' | 'admin'

export interface AuthTokens {
  accessToken: string
  refreshToken: string
  accessExpiresAt: string
  refreshExpiresAt: string
}

/** Decodes the JWT's payload (unverified — verification is the server's job; this is only for
 * client-side UX like nav visibility) to read the `aud` claim, which `/auth/me`'s body does not
 * surface at all. */
export function decodeAudience(accessToken: string): AuthAudience | null {
  try {
    const payload = accessToken.split('.')[1]
    if (!payload) return null
    const json = JSON.parse(atob(payload.replace(/-/g, '+').replace(/_/g, '/'))) as { aud?: string }
    return (json.aud as AuthAudience) ?? null
  } catch {
    return null
  }
}
