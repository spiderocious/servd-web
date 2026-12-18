import { cn } from '@shared/utils/cn'
import { Info, CheckCircle2, AlertTriangle, XCircle } from '@icons'
import type { ReactNode } from 'react'

type BannerType = 'info' | 'positive' | 'warning' | 'negative'

interface BannerProps {
  type?: BannerType
  message: ReactNode
  linkLabel?: string
  onLinkClick?: () => void
  className?: string
}

const configs: Record<BannerType, {
  icon: ReactNode
  bg: string
  border: string
  textColor: string
  linkColor: string
}> = {
  info: {
    icon: <Info size={16} />,
    bg: 'bg-[var(--color-info-bg)]',
    border: 'border-[var(--color-info-border)]',
    textColor: 'text-[var(--color-info-fg)]',
    linkColor: 'text-[var(--color-info-fg)] font-semibold underline-offset-2 hover:underline',
  },
  positive: {
    icon: <CheckCircle2 size={16} />,
    bg: 'bg-[var(--color-positive-bg)]',
    border: 'border-[var(--color-positive-border)]',
    textColor: 'text-[var(--color-positive-fg)]',
    linkColor: 'text-[var(--color-positive-fg)] font-semibold underline-offset-2 hover:underline',
  },
  warning: {
    icon: <AlertTriangle size={16} />,
    bg: 'bg-[var(--color-warning-bg)]',
    border: 'border-[var(--color-warning-border)]',
    textColor: 'text-[var(--color-warning-fg)]',
    linkColor: 'text-[var(--color-warning-fg)] font-semibold underline-offset-2 hover:underline',
  },
  negative: {
    icon: <XCircle size={16} />,
    bg: 'bg-[var(--color-negative-bg)]',
    border: 'border-[var(--color-negative-border)]',
    textColor: 'text-[var(--color-negative-fg)]',
    linkColor: 'text-[var(--color-negative-fg)] font-semibold underline-offset-2 hover:underline',
  },
}

export function Banner({
  type = 'info',
  message,
  linkLabel,
  onLinkClick,
  className,
}: Readonly<BannerProps>) {
  const config = configs[type]

  return (
    <div
      role="alert"
      className={cn(
        'flex items-center gap-2.5 w-full h-10 px-4 rounded-lg border text-[14px] leading-5',
        config.bg,
        config.border,
        config.textColor,
        className,
      )}
    >
      <span className="shrink-0">{config.icon}</span>
      <span className="flex-1">{message}</span>
      {linkLabel && (
        <button
          type="button"
          onClick={onLinkClick}
          className={cn('shrink-0 ml-1', config.linkColor)}
        >
          {linkLabel}
        </button>
      )}
    </div>
  )
}
