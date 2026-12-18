import { useEffect } from 'react'
import { Button } from '@ui/primitives/button'
import { cn } from '@shared/utils/cn'

interface ConfirmDialogProps {
  open: boolean
  title: string
  description?: string
  confirmLabel?: string
  cancelLabel?: string
  danger?: boolean
  loading?: boolean
  onConfirm: () => void
  onCancel: () => void
}

/**
 * Centered dialog on desktop, bottom sheet on mobile — the one confirm
 * surface for destructive/irreversible actions. Replaces window.confirm,
 * which can't be styled or adapted per breakpoint.
 */
export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  danger = false,
  loading = false,
  onConfirm,
  onCancel,
}: Readonly<ConfirmDialogProps>) {
  useEffect(() => {
    if (!open) return
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onCancel()
    }
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = prev
      window.removeEventListener('keydown', onKey)
    }
  }, [open, onCancel])

  if (!open) return null

  return (
    <div
      className="fixed inset-0 z-[200] flex items-end justify-center sm:items-center"
      role="alertdialog"
      aria-modal="true"
      aria-label={title}
    >
      <div
        className="absolute inset-0 bg-black/[0.32]"
        onClick={onCancel}
        aria-hidden="true"
      />

      <div
        className={cn(
          'relative z-10 w-full bg-[var(--color-panel-bg)] shadow-[var(--shadow-2)]',
          'rounded-t-[var(--radius-drawer)] p-5 pb-[max(20px,env(safe-area-inset-bottom))]',
          'sm:max-w-sm sm:rounded-[var(--radius-card)] sm:p-5',
          'animate-[confirm-dialog-in_180ms_ease-out] motion-reduce:animate-none',
        )}
      >
        <h2 className="text-[17px] leading-6 font-semibold text-[var(--color-text-primary)]">
          {title}
        </h2>
        {description && (
          <p className="mt-2 text-[14px] leading-5 text-[var(--color-text-muted)]">
            {description}
          </p>
        )}

        <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button variant="secondary" onClick={onCancel} disabled={loading}>
            {cancelLabel}
          </Button>
          <Button
            variant={danger ? 'danger' : 'primary'}
            onClick={onConfirm}
            loading={loading}
          >
            {confirmLabel}
          </Button>
        </div>
      </div>
    </div>
  )
}
