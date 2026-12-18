/** True when a presigned upload/public URL points at the backend's dev mock storage provider
 * (`https://mock.blob/...`) rather than a real, reachable object store. Parallels
 * `payment-launcher.ts`'s `isMockUrl` for the hosted-checkout flow. */
export function isMockUploadUrl(url: string): boolean {
  return url.startsWith('https://mock.blob/')
}

/**
 * Uploads a file to a presigned target. Against the mock storage provider the URL isn't a real
 * endpoint, so the PUT is skipped as a no-op (per the backend's own doc comment on
 * `MockStorage.PresignUpload`) — the caller can treat the upload as already done and use the
 * presign's `publicUrl` right away.
 */
export async function uploadToPresignedTarget(
  file: File,
  target: { uploadUrl: string; method: string; headers: Record<string, string> },
): Promise<void> {
  if (isMockUploadUrl(target.uploadUrl)) return
  const res = await fetch(target.uploadUrl, {
    method: target.method,
    headers: target.headers,
    body: file,
  })
  if (!res.ok) throw new Error(`Upload failed (${res.status})`)
}
