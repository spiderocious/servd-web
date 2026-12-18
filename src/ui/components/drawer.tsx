import { X } from '@icons'
import { cn } from '@shared/utils/cn'
import { useEffect } from 'react'
import type { ReactNode } from 'react'

type DrawerDirection = 'right' | 'bottom'

interface DrawerProps {
  open: boolean
  direction?: DrawerDirection
  title?: string
  onClose?: () => void
  children: ReactNode
  className?: string
  contentClassName?: string
}

export function Drawer({
  open,
  direction = 'right',
  title,
  onClose,
  children,
  className,
  contentClassName,
}: Readonly<DrawerProps>) {
  useEffect(() => {
    if (!open) return
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = prev }
  }, [open])

  if (!open) return null

  return (
    <div
      className={cn('fixed inset-0 z-50', className)}
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      {/* Scrim */}
      <div
        className="absolute inset-0 bg-black/[0.32]"
        onClick={onClose}
        aria-hidden="true"
        style={{ transition: 'opacity var(--motion-drawer) var(--easing-in-out)' }}
      />

      {/* Panel */}
      <div
        className={cn(
          'absolute bg-[var(--color-panel-bg)] shadow-[var(--shadow-2)] flex flex-col',
          direction === 'right'
            ? 'top-0 right-0 h-full w-80 max-w-full rounded-l-[var(--radius-drawer)]'
            : 'bottom-0 left-0 right-0 max-h-[90dvh] rounded-t-[var(--radius-drawer)]',
          contentClassName,
        )}
        style={{
          transition: `transform var(--motion-drawer) var(--easing-out)`,
        }}
      >
        {/* Header */}
        {(title || onClose) && (
          <div className="flex items-center justify-between px-5 pt-5 pb-4 border-b border-[var(--color-border-subtle)] shrink-0">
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
        <div className="flex-1 overflow-y-auto p-5">{children}</div>
      </div>
    </div>
  )
}
