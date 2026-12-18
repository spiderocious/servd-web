import { Clock, AlertCircle, Play, Check, Utensils } from '@icons'
import { cn } from '@shared/utils/cn'
import type { HTMLAttributes } from 'react'

export type OrderStatus = 'incoming' | 'preparing' | 'ready' | 'served' | 'over_time'
export type PaymentStatus = 'unpaid' | 'paid'

export interface OrderItem {
  quantity: number
  name: string
  options?: string
  note?: string
  price?: string
}

export interface OrderCardProps extends HTMLAttributes<HTMLDivElement> {
  tableNumber: number | string
  orderId: string
  placedTime: string
  meta?: string
  total: string
  paymentStatus?: PaymentStatus
  status: OrderStatus
  items?: OrderItem[]
  kitchenNote?: string
  timerLabel?: string
  size?: 'default' | 'compact'
  onPrimaryAction?: () => void
  onSecondaryAction?: () => void
  primaryActionLabel?: string
  secondaryActionLabel?: string
}

const statusConfig: Record<OrderStatus, { label: string; bg: string; fg: string }> = {
  incoming:   { label: 'New order',      bg: '#dce6fb', fg: '#1e3a8a' },
  preparing:  { label: 'On time',        bg: '#fff4d6', fg: '#9a5f00' },
  over_time:  { label: 'Passed',         bg: '#fde8e8', fg: '#c4282d' },
  ready:      { label: 'Ready to serve', bg: '#d7f4e1', fg: '#157f3d' },
  served:     { label: 'Served',         bg: '#efefed', fg: '#6b6b6b' },
}

const defaultPrimaryLabel: Record<OrderStatus, string> = {
  incoming:  'Start preparing',
  preparing: 'Mark as ready',
  over_time: 'Mark as ready',
  ready:     'Mark as served',
  served:    '',
}

const defaultSecondaryLabel: Record<OrderStatus, string> = {
  incoming:  'View order',
  preparing: 'Add 5 mins',
  over_time: 'Add 5 mins',
  ready:     'View order',
  served:    '',
}

export function OrderCard({
  tableNumber,
  orderId,
  placedTime,
  meta,
  total,
  paymentStatus = 'unpaid',
  status,
  items = [],
  kitchenNote,
  timerLabel,
  size = 'default',
  onPrimaryAction,
  onSecondaryAction,
  primaryActionLabel,
  secondaryActionLabel,
  className,
  ...rest
}: Readonly<OrderCardProps>) {
  const sc = statusConfig[status]
  const isOverTime = status === 'over_time'
  const isServed = status === 'served'

  return (
    <div
      className={cn(
        // Figma: rounded-[12px], px-28px py-24px, gap-18px between sections
        'rounded-[12px] bg-[var(--color-panel-bg)] border flex flex-col gap-[18px] px-[28px] py-[24px] overflow-hidden',
        isOverTime
          ? 'border-[var(--color-negative-fg)]'
          : 'border-[var(--color-border-subtle)]',
        className,
      )}
      {...rest}
    >
      {/* Header — table tile + info block + total/status */}
      <div className="flex items-start gap-[16px]">
        {/* Table tile — 52×52, rounded-[12px], brand-muted bg */}
        <div
          className="shrink-0 flex flex-col items-center justify-center w-[52px] h-[52px] rounded-[12px] bg-[#dce6fb]"
          aria-hidden="true"
        >
          <span className="text-[10px] leading-[13px] font-semibold text-[var(--color-brand-primary)] tracking-[-0.04px] uppercase">
            TABLE
          </span>
          <span className="text-[16px] leading-[20px] font-medium text-[var(--color-brand-primary)] tracking-[-0.096px]">
            {tableNumber}
          </span>
        </div>

        {/* Info — table name + orderId + paid badge, then meta */}
        <div className="flex-1 min-w-0 flex flex-col gap-[4px]">
          {/* Title row — wrapping flex, gap-[4px_10px] */}
          <div className="flex flex-wrap items-baseline gap-x-[10px] gap-y-[4px]">
            <span className="text-[16px] leading-[22px] font-medium text-[var(--color-text-primary)]">
              Table {tableNumber}
            </span>
            <span className="text-[14px] leading-5 font-normal text-[var(--color-text-muted)]">
              {orderId}
            </span>
            {paymentStatus === 'paid' && (
              <span className="inline-flex items-center px-[8px] py-[2px] rounded-[99px] bg-[#ddf3e4] text-[#1b6b3a] text-[11px] font-semibold leading-4">
                Paid
              </span>
            )}
          </div>
          {/* Meta row */}
          <span className="text-[14px] leading-5 font-normal text-[var(--color-text-muted)]">
            {placedTime}{meta ? ` · ${meta}` : ''}
          </span>
        </div>

        {/* Total + status badge */}
        <div className="shrink-0 flex flex-col items-end gap-[6px]">
          <span className="text-[16px] leading-[22px] font-medium text-[var(--color-text-primary)]">
            {total}
          </span>
          {timerLabel ? (
            <div className={cn(
              'flex items-center gap-[4px] px-[8px] py-[3px] rounded-pill text-[11px] leading-4 font-semibold',
              isOverTime
                ? 'bg-[var(--color-negative-bg)] text-[var(--color-negative-fg)]'
                : 'bg-[var(--color-warning-bg)] text-[var(--color-warning-fg)]',
            )}>
              <Clock size={10} aria-hidden="true" />
              {timerLabel}
            </div>
          ) : (
            <span
              className="inline-flex items-center px-[10px] py-[4px] rounded-[99px] text-[11px] font-semibold leading-4"
              style={{ backgroundColor: sc.bg, color: sc.fg }}
            >
              {sc.label}
            </span>
          )}
        </div>
      </div>

      {/* Items + kitchen note — border-t, indented pl-[68px] (52px tile + 16px gap) */}
      {(items.length > 0 || kitchenNote) && size !== 'compact' && (
        <div className="border-t border-[var(--color-border-subtle)] pt-[18px] pl-[68px] flex flex-col gap-[12px]">
          {items.map((item, i) => (
            // Figma: gap-[14px] between qty chip and dish text
            <div key={i} className="flex items-start justify-between gap-3">
              <div className="flex gap-[14px] items-start min-w-0 flex-1">
                {/* Qty chip — px-8 py-2 rounded-[6px] bg-[#efefed], shows "2×" */}
                <span className="inline-flex items-center px-[8px] py-[2px] rounded-[6px] bg-[#efefed] text-[14px] font-semibold text-[var(--color-text-primary)] leading-5 shrink-0 tracking-[-0.056px]">
                  {item.quantity}×
                </span>
                <div className="flex flex-col gap-[2px] min-w-0">
                  <span className="text-[15px] leading-5 font-normal text-[var(--color-text-primary)] tracking-[-0.06px]">
                    {item.name}
                  </span>
                  {item.options && (
                    <span className="text-[13px] leading-[18px] font-normal text-[var(--color-text-muted)] tracking-[-0.026px]">
                      {item.options}
                    </span>
                  )}
                  {item.note && (
                    <span className="text-[13px] leading-[18px] font-normal text-[var(--color-text-muted)] tracking-[-0.026px]">
                      {item.note}
                    </span>
                  )}
                </div>
              </div>
              {item.price && (
                <span className="text-[14px] leading-5 font-normal text-[var(--color-text-primary)] whitespace-nowrap shrink-0 tracking-[-0.056px]">
                  {item.price}
                </span>
              )}
            </div>
          ))}

          {/* Kitchen note — inside items section, full width */}
          {kitchenNote && (
            <div className="flex items-start gap-[10px] px-[12px] py-[10px] rounded-[8px] bg-[#f5f5f4]">
              <Utensils size={16} className="mt-0.5 shrink-0 text-[var(--color-text-muted)]" aria-hidden="true" />
              <p className="text-[13px] leading-[18px] font-normal text-[var(--color-text-primary)] tracking-[-0.026px]">
                {kitchenNote}
              </p>
            </div>
          )}
        </div>
      )}

      {/* Over-time warning */}
      {isOverTime && (
        <div className="flex items-start gap-2 px-3 py-2.5 rounded-lg bg-[var(--color-negative-bg)]">
          <AlertCircle size={14} className="mt-0.5 shrink-0 text-[var(--color-negative-fg)]" aria-hidden="true" />
          <div>
            <p className="text-[13px] leading-[18px] font-semibold text-[var(--color-negative-fg)]">
              This order has passed its 20 min prep time
            </p>
            <p className="text-[13px] leading-[18px] text-[var(--color-negative-fg)]">
              The timer is paused. Add more time, or mark it ready if it&apos;s done.
            </p>
          </div>
        </div>
      )}

      {/* Actions — pl-[68px], gap-[10px], pill buttons px-[18px] py-[10px] */}
      {!isServed && (onPrimaryAction ?? onSecondaryAction) && (
        <div className="pl-[68px] flex gap-[10px]">
          {onPrimaryAction && (
            <button
              type="button"
              onClick={onPrimaryAction}
              className="inline-flex items-center justify-center gap-[6px] px-[18px] py-[10px] rounded-pill bg-[var(--color-brand-primary)] text-[13px] font-semibold text-white leading-5 hover:opacity-90 transition-opacity"
            >
              {status === 'incoming' ? <Play size={12} aria-hidden="true" /> : <Check size={13} aria-hidden="true" />}
              {primaryActionLabel ?? defaultPrimaryLabel[status]}
            </button>
          )}
          {onSecondaryAction && (
            <button
              type="button"
              onClick={onSecondaryAction}
              className="inline-flex items-center justify-center gap-[6px] px-[18px] py-[10px] rounded-pill border border-[var(--color-border-subtle)] text-[13px] font-medium text-[var(--color-text-primary)] leading-5 hover:bg-[var(--color-page-bg)] transition-colors"
            >
              {secondaryActionLabel ?? defaultSecondaryLabel[status]}
            </button>
          )}
        </div>
      )}
    </div>
  )
}
