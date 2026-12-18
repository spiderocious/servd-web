import { TrendingUp, TrendingDown } from '@icons'
import { cn } from '@shared/utils/cn'
import type { HTMLAttributes } from 'react'

export interface StatCardProps extends HTMLAttributes<HTMLDivElement> {
  label: string
  value: string
  delta?: string
  deltaDirection?: 'up' | 'down' | 'neutral'
  selected?: boolean
  meta?: string
}

export function StatCard({
  label,
  value,
  delta,
  deltaDirection = 'neutral',
  selected = false,
  meta,
  className,
  ...rest
}: Readonly<StatCardProps>) {
  return (
    <div
      className={cn(
        // Figma: rounded-[12px], padding pt-20px pb-22px px-24px, gap-10px
        'rounded-[12px] bg-[var(--color-panel-bg)] flex flex-col gap-[10px] items-start pb-[22px] pt-[20px] px-[24px]',
        'border',
        selected
          ? 'border-[var(--color-text-primary)]'
          : 'border-[var(--color-border-subtle)]',
        className,
      )}
      {...rest}
    >
      {/* Label — 15/20 Regular, text-muted, tracking -0.06px */}
      <span className="text-[15px] leading-5 font-normal text-[var(--color-text-muted)] tracking-[-0.06px] whitespace-nowrap">
        {label}
      </span>

      {/* Value — 30/38 Medium, tracking -0.6px */}
      <span className="text-[30px] leading-[38px] font-medium tracking-[-0.6px] text-[var(--color-text-primary)] w-full overflow-hidden text-ellipsis whitespace-nowrap">
        {value}
      </span>

      {/* Delta — icon coloured, text is text-primary */}
      {delta && (
        <div className="flex items-center gap-[6px]">
          {deltaDirection === 'up' && (
            <TrendingUp size={16} className="text-[var(--color-positive-fg)] shrink-0" aria-hidden="true" />
          )}
          {deltaDirection === 'down' && (
            <TrendingDown size={16} className="text-[var(--color-negative-fg)] shrink-0" aria-hidden="true" />
          )}
          <span className="text-[14px] leading-5 font-normal tracking-[-0.056px] text-[var(--color-text-primary)] whitespace-nowrap">
            {delta}
          </span>
        </div>
      )}

      {meta && (
        <span className="text-[14px] leading-5 font-normal text-[var(--color-text-muted)] tracking-[-0.056px]">
          {meta}
        </span>
      )}
    </div>
  )
}
