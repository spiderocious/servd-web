import { execFileSync } from 'node:child_process'

/**
 * Dev-only: the backend never returns the OTP code in an API response (by design — it's sent by
 * email in production), it only logs it and stores it in Redis at `otp:code:<email>`. For local
 * e2e runs against the real backend (no mock SMS/email provider), we read it directly from Redis
 * the same way a developer would per backend-integration.md's OTP-without-SMS section.
 */
export function readOtpFromRedis(email: string): string {
  const value = execFileSync('redis-cli', ['GET', `otp:code:${email}`]).toString().trim()
  if (!value) throw new Error(`No OTP found in Redis for ${email} — is the local backend running?`)
  return value
}

/**
 * Confirmed from backend source (internal/platform/httpx/ratelimit.go,
 * internal/platform/auth/otp.go): the per-IP auth rate limit is a FIXED window — only 5 requests
 * total per 10 minutes across every `/auth/*` call from this machine, with the window's TTL set
 * once on the first hit and never extended by later hits. Retrying a failed `/auth/otp` call
 * burns one of those 5 slots per attempt, so a retry loop can exhaust the whole 10-minute budget
 * in seconds and then has nothing left to retry with — see flagged.md FLAG-10. The fix is to never
 * retry: request each OTP exactly once per email, and simply wait out the much shorter per-email
 * resend cooldown (30s, confirmed from internal/platform/auth/otp.go) when two OTPs are needed for
 * the same email in one test.
 */
export const OTP_RESEND_COOLDOWN_MS = 31_000

export async function requestOtpOnce(email: string, baseUrl = 'http://localhost:8090'): Promise<void> {
  const res = await fetch(`${baseUrl}/api/v1/auth/otp`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ address: email }),
  })
  const body = (await res.json()) as { ok: boolean; code?: string; message?: string }
  if (!body.ok) throw new Error(`/auth/otp failed for ${email}: ${JSON.stringify(body)}`)
}
