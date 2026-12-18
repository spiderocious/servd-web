import { Clock, AlertTriangle, Check } from '@icons'
import { cn } from '@shared/utils/cn'
import type { HTMLAttributes, ReactNode } from 'react'

export interface TicketItem {
  quantity: number
  name: string
  note?: string | null
  done?: boolean
  /** How long ago this line was marked done (e.g. "2m ago"), shown next to its name once done. */
  doneLabel?: string | null
}

export type TicketStatus = 'new' | 'preparing' | 'ready'

export interface KitchenTicketProps extends HTMLAttributes<HTMLDivElement> {
  tableNumber: number | string
  orderId: string
  location?: string
  serverName?: string
  timerLabel?: string
  late?: boolean
  items: TicketItem[]
  allergyNote?: string
  status?: TicketStatus
  onToggleItem?: (index: number) => void
  onAction?: () => void
  actionLabel?: string
  actionDisabled?: boolean
  /** Extra content rendered between the item list and the action button (e.g. a station picker). */
  footerSlot?: ReactNode
}

const statusActionMap: Record<TicketStatus, string> = {
  new: 'Start cooking',
  preparing: 'Mark ready',
  ready: 'Waiting for pickup',
}

function accentAndTimerClasses(status: TicketStatus, late: boolean) {
  if (status === 'ready') {
    return {
      accent: 'bg-[var(--color-positive-solid)]',
      border: 'border-[var(--color-border-subtle)]',
      badgeBg: 'bg-[var(--color-positive-bg)]',
      badgeFg: 'text-[var(--color-positive-fg)]',
      icon: Check,
    }
  }
  if (late) {
    return {
      accent: 'bg-[var(--color-negative-solid)]',
      border: 'border-[1.5px] border-[var(--color-negative-border)]',
      badgeBg: 'bg-[var(--color-negative-bg)]',
      badgeFg: 'text-[var(--color-negative-fg)]',
      icon: AlertTriangle,
    }
  }
  if (status === 'preparing') {
    return {
      accent: 'bg-[var(--color-warning-solid)]',
      border: 'border-[var(--color-border-subtle)]',
      badgeBg: 'bg-[var(--color-warning-bg)]',
      badgeFg: 'text-[var(--color-warning-fg)]',
      icon: Clock,
    }
  }
  return {
    accent: 'bg-[var(--color-brand-primary)]',
    border: 'border-[var(--color-border-subtle)]',
    badgeBg: 'bg-[var(--color-brand-primary-muted)]',
    badgeFg: 'text-[var(--color-brand-primary)]',
    icon: Clock,
  }
}

export function KitchenTicket({
  tableNumber,
  orderId,
  location,
  serverName,
  timerLabel,
  late = false,
  items,
  allergyNote,
  status = 'new',
  onToggleItem,
  onAction,
  actionLabel,
  actionDisabled = false,
  footerSlot,
  className,
  ...rest
}: Readonly<KitchenTicketProps>) {
  const tone = accentAndTimerClasses(status, late)
  const TimerIcon = tone.icon
  const isReady = status === 'ready'

  return (
    <div
      className={cn(
        'rounded-[14px] bg-[var(--color-panel-bg)] overflow-hidden flex flex-col',
        tone.border,
        className,
      )}
      {...rest}
    >
      <div className={cn('h-[4px] w-full shrink-0', tone.accent)} aria-hidden="true" />

      <div className="flex flex-col gap-3 pt-[14px] pb-4 px-4">
        {/* Header */}
        <div className="flex items-center gap-2.5">
          <div className="flex-1 flex flex-col gap-0.5 min-w-0">
            <span className="text-[18px] leading-6 font-semibold text-[var(--color-text-primary)] truncate">
              Table {tableNumber}
            </span>
            <span className="text-[12px] leading-4 text-[var(--color-text-muted)] truncate">
              {orderId}
              {location && ` · ${location}`}
              {serverName && ` · ${serverName}`}
            </span>
          </div>

          {timerLabel && (
            <div className={cn('flex items-center gap-[5px] px-2.5 py-[5px] rounded-pill shrink-0', tone.badgeBg)}>
              <TimerIcon size={14} className={tone.badgeFg} aria-hidden="true" />
              <span className={cn('text-[13px] leading-[18px] font-semibold tabular-nums whitespace-nowrap', tone.badgeFg)}>
                {timerLabel}
              </span>
            </div>
          )}
        </div>

        {/* Items */}
        <div className="flex flex-col gap-2.5">
          {items.map((item, i) => (
            <div key={i} className="flex items-start gap-2.5">
              <button
                type="button"
                disabled={!onToggleItem}
                onClick={() => onToggleItem?.(i)}
                aria-pressed={!!item.done}
                aria-label={`Mark ${item.name} ${item.done ? 'not done' : 'done'}`}
                className={cn(
                  'mt-0.5 shrink-0 w-5 h-5 rounded-[6px] flex items-center justify-center transition-colors',
                  item.done
                    ? 'bg-[var(--color-positive-solid)]'
                    : 'border-[1.5px] border-[var(--color-border-subtle)] bg-[var(--color-panel-bg)]',
                  onToggleItem && 'cursor-pointer',
                )}
              >
                {item.done && <Check size={14} className="text-white" aria-hidden="true" />}
              </button>
              <span className="text-[15px] leading-5 font-semibold text-[var(--color-text-primary)] shrink-0">
                {item.quantity}×
              </span>
              <div className="flex flex-col gap-px min-w-0">
                <span
                  className={cn(
                    'text-[15px] leading-5 font-medium',
                    item.done ? 'line-through text-[var(--color-text-muted)]' : 'text-[var(--color-text-primary)]',
                  )}
                >
                  {item.name}
                  {item.done && item.doneLabel && (
                    <span className="font-normal text-[var(--color-text-muted)]"> · {item.doneLabel}</span>
                  )}
                </span>
                {item.note && (
                  <span
                    className={cn(
                      'text-[12px] leading-4',
                      item.done ? 'text-[var(--color-text-muted)]' : 'text-[var(--color-text-muted)]',
                    )}
                  >
                    {item.note}
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>

        {/* Allergy note */}
        {allergyNote && (
          <div className="flex items-start gap-2 px-2.5 py-2 rounded-lg bg-[var(--color-warning-bg)]">
            <AlertTriangle size={14} className="mt-0.5 shrink-0 text-[var(--color-warning-fg)]" aria-hidden="true" />
            <p className="text-[12px] leading-4 font-medium text-[var(--color-warning-fg)]">
              {allergyNote}
            </p>
          </div>
        )}

        {footerSlot}

        {/* Action button */}
        {(onAction || isReady) && (
          <button
            type="button"
            onClick={onAction}
            disabled={isReady || actionDisabled}
            className={cn(
              'w-full rounded-[10px] py-3 text-[15px] leading-5 font-semibold transition-colors',
              'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-border-focus)] focus-visible:ring-offset-2',
              isReady
                ? 'bg-[var(--color-page-bg)] text-[var(--color-text-muted)] cursor-not-allowed'
                : status === 'preparing'
                  ? 'bg-[var(--color-positive-solid)] text-white hover:brightness-95'
                  : 'bg-[var(--color-brand-primary)] text-white hover:bg-[var(--color-brand-primary-hover)]',
            )}
          >
            {actionLabel ?? statusActionMap[status]}
          </button>
        )}
      </div>
    </div>
  )
}
