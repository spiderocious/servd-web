import { TrendingUp } from '@icons'
import { cn } from '@shared/utils/cn'

interface BestSellerCardProps {
  rank?: number
  itemName: string
  category: string
  gross: string
  orderCount: number
  className?: string
}

export function BestSellerCard({
  rank,
  itemName,
  category,
  gross,
  orderCount,
  className,
}: Readonly<BestSellerCardProps>) {
  return (
    <div className={cn('flex items-center gap-3 p-4 bg-[var(--color-panel-bg)] rounded-[var(--radius-card)] border border-[var(--color-border-subtle)]', className)}>
      {rank !== undefined && (
        <div className="shrink-0 w-7 h-7 rounded-full bg-[var(--color-page-bg)] flex items-center justify-center text-[12px] font-semibold text-[var(--color-text-muted)]">
          {rank}
        </div>
      )}

      <div className="flex-1 min-w-0">
        <p className="text-[15px] leading-5 font-semibold text-[var(--color-text-primary)] truncate">{itemName}</p>
        <p className="text-[13px] leading-[18px] text-[var(--color-text-muted)]">{category}</p>
      </div>

      <div className="shrink-0 text-right">
        <p className="text-[15px] leading-5 font-semibold text-[var(--color-text-primary)]">{gross}</p>
        <p className="text-[13px] leading-[18px] text-[var(--color-text-muted)] flex items-center gap-0.5 justify-end">
          <TrendingUp size={12} />
          {orderCount} orders
        </p>
      </div>
    </div>
  )
}
