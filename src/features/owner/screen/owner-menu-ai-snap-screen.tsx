import { useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { X, Plus } from '@icons'
import { ROUTES } from '@shared/constants/routes'
import { apiClient } from '@shared/services/api-client'
import { EP } from '@shared/constants/endpoints'
import { useToast } from '@shared/context/toast-context'
import { ApiError } from '@shared/types/api-error'
import { resolveError } from '@shared/api/codes'
import { uploadToPresignedTarget } from '@shared/services/upload-launcher'
import type { PresignView } from '../types/upload'
import type { AiSnapJobView } from '../types/aisnap'

interface Photo {
  id: string
  file: File
  previewUrl: string
}

/**
 * FLAG-14: real flow — upload each photo via POST /owner/uploads (mock storage treats the PUT as
 * a no-op and returns a usable publicUrl immediately), then create a real AI-Snap job from the
 * resulting refs. The mock vision provider extracts synchronously, so the job already comes back
 * in `review` status; the processing screen still polls (a real vision provider may be async).
 */
/**
 * @figma-screen Owner · Menu · AI Snap · Add photos
 * @figma-node   2300:18865
 * @figma-url    https://www.figma.com/design/dsroCp3uKgv0ksHAbiB2en/Servd?node-id=2300-18865
 * @figma-mobile 2304:19049
 * @figma-verified 2026-12-18
 * @route /owner/menu/ai-snap  (and /owner/menu/ai-snap/photos)
 * @figma-note Take/upload photos step. Frames in section "Menus · AI Snap flow" (2300:18864):
 *   empty 2300:18865, 3-added 2300:18950, upload-errors 2300:19061, snap-with-phone 2300:19172,
 *   camera (mobile) 2304:19083. Fully wired incl. uploads (NOTE-38); ai_snap is Pro-plan gated.
 */
export function OwnerMenuAiSnapScreen() {
  const navigate = useNavigate()
  const location = useLocation()
  const { toast } = useToast()
  const state = (location.state as { menuName?: string; groupId?: string } | null) ?? null
  const menuName = state?.menuName ?? 'New menu'
  const groupId = state?.groupId

  const [photos, setPhotos] = useState<Photo[]>([])
  const [busy, setBusy] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  const addPhotos = (files: FileList | null) => {
    if (!files) return
    const next = Array.from(files).map((file) => ({
      id: `${file.name}-${file.size}-${Date.now()}-${Math.random()}`,
      file,
      previewUrl: URL.createObjectURL(file),
    }))
    setPhotos((prev) => [...prev, ...next])
  }

  const removePhoto = (id: string) =>
    setPhotos((prev) => prev.filter((p) => p.id !== id))

  const analyse = async () => {
    if (photos.length === 0 || busy) return
    setBusy(true)
    try {
      const imageRefs: string[] = []
      for (const photo of photos) {
        const presign = await apiClient.post<PresignView>(EP.OWNER_UPLOADS, {
          kind: 'aisnap',
          contentType: photo.file.type || 'application/octet-stream',
          filename: photo.file.name,
        })
        await uploadToPresignedTarget(photo.file, presign)
        imageRefs.push(presign.publicUrl)
      }
      const job = await apiClient.post<AiSnapJobView>(EP.OWNER_AISNAP_JOBS, {
        imageRefs,
        menuGroupId: groupId,
      })
      navigate(ROUTES.OWNER.MENU_AI_SNAP_PROCESSING.absPath, {
        state: { menuName, groupId, jobId: job.id, photoCount: photos.length },
      })
    } catch (err) {
      toast(err instanceof ApiError ? resolveError(err).message : 'Could not analyse those photos.', 'error')
      setBusy(false)
    }
  }

  return (
    <div className="min-h-screen bg-[var(--color-page-bg)] flex flex-col">
      {/* Top bar */}
      <div className="flex items-center justify-between px-[32px] h-[64px] border-b border-[var(--color-border-subtle)] bg-[var(--color-panel-bg)]">
        <div className="flex items-center gap-[12px]">
          <button
            type="button"
            onClick={() => navigate(ROUTES.OWNER.MENU_ADD.absPath)}
            className="w-[32px] h-[32px] flex items-center justify-center rounded-[8px] hover:bg-[var(--color-page-bg)] text-[var(--color-text-muted)] transition-colors"
          >
            <X size={18} />
          </button>
          <span className="text-[13px] font-medium text-[var(--color-text-muted)]">
            {menuName} · AI Snap
          </span>
        </div>

        {/* Step dots */}
        <div className="flex items-center gap-[6px]">
          {[0, 1, 2, 3].map((i) => (
            <span
              key={i}
              className={`rounded-full transition-all ${i === 1 ? 'w-[20px] h-[6px] bg-[var(--color-brand-primary)]' : 'w-[6px] h-[6px] bg-[var(--color-border-subtle)]'}`}
            />
          ))}
        </div>

        <button
          type="button"
          disabled={photos.length === 0 || busy}
          onClick={analyse}
          className="flex items-center gap-[8px] px-[18px] py-[8px] rounded-pill bg-[var(--color-brand-primary)] text-[13px] font-medium text-white transition-opacity disabled:opacity-40 disabled:cursor-not-allowed hover:opacity-90"
        >
          {busy ? 'Analysing…' : 'Analyse photos'}
        </button>
      </div>

      {/* Body */}
      <div className="flex-1 flex flex-col items-center px-[64px] py-[48px] max-w-[900px] mx-auto w-full">
        <div className="flex flex-col gap-[8px] text-center mb-[24px]">
          <h1 className="text-[22px] font-semibold text-[var(--color-text-primary)] tracking-tight">
            Take photos of your menu
          </h1>
          <p className="text-[13px] text-[var(--color-text-muted)]">
            Add multiple pages — we'll extract every dish, price and category.
          </p>
        </div>

        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          multiple
          hidden
          onChange={(e) => {
            addPhotos(e.target.files)
            e.target.value = ''
          }}
        />

        <div className="grid grid-cols-4 gap-[16px] w-full">
          {photos.map((photo) => (
            <div
              key={photo.id}
              className="relative rounded-[12px] overflow-hidden aspect-[3/4] border border-[var(--color-border-subtle)]"
            >
              <img src={photo.previewUrl} alt="" className="absolute inset-0 size-full object-cover" />
              <button
                type="button"
                aria-label="Remove photo"
                onClick={() => removePhoto(photo.id)}
                className="absolute top-[8px] right-[8px] w-[24px] h-[24px] rounded-full bg-black/60 text-white flex items-center justify-center hover:bg-black/80"
              >
                <X size={14} />
              </button>
            </div>
          ))}
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            disabled={busy}
            className="rounded-[12px] border-2 border-dashed border-[var(--color-border-subtle)] aspect-[3/4] flex flex-col items-center justify-center gap-[8px] text-[var(--color-text-muted)] bg-[var(--color-panel-bg)] hover:border-[var(--color-brand-primary)] hover:text-[var(--color-brand-primary)] transition-colors disabled:opacity-50 disabled:pointer-events-none"
          >
            <div className="w-[40px] h-[40px] rounded-full border-2 border-current flex items-center justify-center">
              <Plus size={20} />
            </div>
            <span className="text-[13px] font-medium">Add photo</span>
          </button>
        </div>
      </div>
    </div>
  )
}
