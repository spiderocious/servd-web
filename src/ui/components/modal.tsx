import { X } from '@icons'
import { cn } from '@shared/utils/cn'
import { useEffect } from 'react'
import type { ReactNode } from 'react'

interface ModalProps {
  open: boolean
  title?: string
  onClose?: () => void
  children: ReactNode
  className?: string
  contentClassName?: string
}

export function Modal({
  open,
  title,
  onClose,
  children,
  className,
  contentClassName,
}: Readonly<ModalProps>) {
  useEffect(() => {
    if (!open) return
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = prev }
  }, [open])

  if (!open) return null

  return (
    <div
      className={cn('fixed inset-0 z-50 flex items-center justify-center p-4', className)}
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      {/* Scrim */}
      <div
        className="absolute inset-0 bg-black/[0.32]"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Panel */}
      <div
        className={cn(
          'relative z-10 w-full max-w-md bg-[var(--color-panel-bg)] rounded-[var(--radius-card)] shadow-[var(--shadow-2)]',
          contentClassName,
        )}
      >
        {/* Header */}
        {(title || onClose) && (
          <div className="flex items-center justify-between px-5 pt-5 pb-4 border-b border-[var(--color-border-subtle)]">
            {title && (
              <h2 className="text-[17px] leading-6 font-semibold text-[var(--color-text-primary)]">{title}</h2>
            )}
            {onClose && (
              <button
                type="button"
                onClick={onClose}
                aria-label="Close"
                className="ml-auto w-8 h-8 flex items-center justify-center rounded-full text-[var(--color-text-muted)] hover:bg-[var(--color-page-bg)] transition-colors"
              >
                <X size={16} />
              </button>
            )}
          </div>
        )}

        <div className="p-5">{children}</div>
      </div>
    </div>
  )
}
