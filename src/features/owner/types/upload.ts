/** POST /owner/uploads request (FLAG-14). `kind` is a logical bucket the mock storage provider
 * uses to namespace object keys (e.g. "aisnap"); a real provider may use it for bucket routing. */
export interface PresignReq {
  kind: string
  contentType: string
  filename: string
}

/** POST /owner/uploads response. Upload the file with `method` to `uploadUrl` using `headers`,
 * then use `publicUrl` as the stored reference (e.g. in aisnap's `imageRefs`). The mock storage
 * provider returns a `https://mock.blob/...` host that isn't a real reachable endpoint — see
 * `isMockUploadUrl` in `@shared/services/upload-launcher`, which skips the PUT for it. */
export interface PresignView {
  uploadUrl: string
  method: string
  headers: Record<string, string>
  objectRef: string
  publicUrl: string
  expiresInSeconds: number
}
