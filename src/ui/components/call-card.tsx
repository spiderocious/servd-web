import { Clock, Bell } from '@icons'
import { cn } from '@shared/utils/cn'
import type { HTMLAttributes } from 'react'

export interface CallCardProps extends HTMLAttributes<HTMLDivElement> {
  tableNumber: number | string
  reason: string
  location?: string
  note?: string
  timer?: string
  onAccept?: () => void
  onPass?: () => void
  accepting?: boolean
}

export function CallCard({
  tableNumber,
  reason,
  location,
  note,
  timer,
  onAccept,
  onPass,
  accepting = false,
  className,
  ...rest
}: Readonly<CallCardProps>) {
  return (
    <div
      className={cn(
        // Figma: gap-14px, p-16px, rounded-16px
        'flex flex-col gap-[14px] p-[16px] rounded-[16px] bg-[var(--color-panel-bg)] border border-[var(--color-border-subtle)]',
        className,
      )}
      {...rest}
    >
      {/* Header */}
      <div className="flex items-start gap-[12px]">
        {/* Table tile — 52×52, radius-12, warning-bg */}
        <div
          className="shrink-0 flex flex-col items-center justify-center w-[52px] h-[52px] rounded-[12px] bg-[var(--color-warning-bg)]"
          aria-hidden="true"
        >
          <span className="text-[9px] leading-[12px] font-semibold text-[var(--color-warning-fg)] tracking-[0.6px] uppercase">
            TABLE
          </span>
          <span className="text-[20px] leading-[24px] font-semibold text-[var(--color-warning-fg)]">
            {tableNumber}
          </span>
        </div>

        {/* Info */}
        <div className="flex-1 flex flex-col gap-[3px] min-w-0">
          <span className="text-[16px] leading-[22px] font-semibold text-[var(--color-text-primary)]">
            {reason}
          </span>
          {location && (
            <span className="text-[13px] leading-[18px] font-normal text-[var(--color-text-muted)]">
              {location}
            </span>
          )}
        </div>

        {/* Timer pill — warning-bg */}
        {timer && (
          <div className="shrink-0 flex items-center gap-[4px] px-[8px] py-[3px] rounded-pill bg-[var(--color-warning-bg)]">
            <Clock size={12} className="text-[var(--color-warning-fg)]" aria-hidden="true" />
            <span className="text-[11px] leading-[16px] font-semibold text-[var(--color-warning-fg)]">
              {timer}
            </span>
          </div>
        )}
      </div>

      {/* Note — bg #efefed (kbd-bg), radius-10, px-12 py-10 */}
      {note && (
        <div className="px-[12px] py-[10px] rounded-[10px] bg-[#efefed]">
          <p className="text-[13px] leading-[18px] font-normal text-[var(--color-text-primary)]">
            &ldquo;{note}&rdquo;
          </p>
        </div>
      )}

      {/* Actions — gap-8, Pass shrink-0, Accept flex-1 */}
      <div className="flex gap-[8px] items-start">
        {onPass && (
          <button
            type="button"
            onClick={onPass}
            className="shrink-0 inline-flex items-center justify-center px-[16px] py-[12px] rounded-pill border border-[var(--color-border-subtle)] text-[14px] leading-5 font-semibold text-[var(--color-text-primary)] hover:bg-[var(--color-page-bg)] transition-colors"
          >
            Pass
          </button>
        )}
        {onAccept && (
          <button
            type="button"
            onClick={onAccept}
            disabled={accepting}
            className="flex-1 inline-flex items-center justify-center gap-[8px] px-[16px] py-[12px] rounded-pill bg-[var(--color-brand-primary)] text-[14px] leading-5 font-semibold text-white hover:bg-[var(--color-brand-primary-hover)] transition-colors disabled:opacity-60"
          >
            <Bell size={16} aria-hidden="true" />
            Accept call
          </button>
        )}
      </div>
    </div>
  )
}
