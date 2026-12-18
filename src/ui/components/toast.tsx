import { cn } from '@shared/utils/cn'
import { toastCloseUrl, toastErrorUrl, toastInfoUrl, toastSuccessUrl } from '@ui/assets/toast'
import type { HTMLAttributes } from 'react'

export interface ToastProps extends HTMLAttributes<HTMLDivElement> {
  type?: 'success' | 'error' | 'info'
  message: string
  action?: { label: string; onClick: () => void }
  onDismiss?: () => void
}

const iconMap = {
  success: toastSuccessUrl,
  error:   toastErrorUrl,
  info:    toastInfoUrl,
} as const

/** Servd toast — Figma ServdToast (2144:1417). Theme comes from --color-toast-* tokens. */
export function Toast({
  type = 'success',
  message,
  action,
  onDismiss,
  className,
  ...rest
}: Readonly<ToastProps>) {
  return (
    <div
      role={type === 'error' ? 'alert' : 'status'}
      aria-live={type === 'error' ? 'assertive' : 'polite'}
      className={cn(
        'inline-flex items-center gap-[12px] pl-[14px] pr-[12px] py-[12px] rounded-[12px]',
        'bg-[var(--color-toast-bg)] text-[var(--color-toast-fg)]',
        'shadow-[var(--shadow-toast)]',
        'text-[14px] leading-[20px] tracking-[-0.056px]',
        className,
      )}
      {...rest}
    >
      <img src={iconMap[type]} alt="" width={18} height={18} className="block shrink-0 size-[18px]" />
      <p className="font-normal">{message}</p>
      {action && (
        <button
          type="button"
          onClick={action.onClick}
          className="shrink-0 font-medium rounded-[4px] hover:opacity-80 transition-opacity focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current"
        >
          {action.label}
        </button>
      )}
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss notification"
          className="shrink-0 grid place-items-center size-[16px] rounded-[4px] hover:opacity-70 transition-opacity focus-visible:outline-2 focus-visible:outline-current"
        >
          <img src={toastCloseUrl} alt="" width={16} height={16} className="block size-[16px]" />
        </button>
      )}
    </div>
  )
}
