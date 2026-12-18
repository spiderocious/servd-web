import { cn } from '@shared/utils/cn'

interface ItemCardGridProps {
  name: string
  price: string
  originalPrice?: string
  variationCount?: number
  imageUrl?: string
  onClick?: () => void
  className?: string
}

export function ItemCardGrid({
  name,
  price,
  originalPrice,
  variationCount,
  imageUrl,
  onClick,
  className,
}: Readonly<ItemCardGridProps>) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn('flex flex-col text-left bg-[var(--color-panel-bg)] rounded-[var(--radius-card)] overflow-hidden border border-[var(--color-border-subtle)]', className)}
    >
      {/* Image */}
      <div className="relative w-full aspect-square bg-[var(--color-page-bg)] overflow-hidden">
        {imageUrl ? (
          <img src={imageUrl} alt={name} className="w-full h-full object-cover" />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-[var(--color-text-disabled)]">
            <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
              <path d="M3 11h18M12 3v18M6.5 3C6.5 7 5 9 3 11M17.5 3C17.5 7 19 9 21 11" />
            </svg>
          </div>
        )}

        {variationCount !== undefined && variationCount > 0 && (
          <span className="absolute top-2 right-2 inline-flex items-center h-5 px-1.5 rounded-md bg-[var(--color-panel-bg)] text-[11px] font-medium text-[var(--color-text-muted)] border border-[var(--color-border-subtle)]">
            {variationCount} variations
          </span>
        )}
      </div>

      {/* Info */}
      <div className="p-3">
        <p className="text-[14px] leading-5 font-medium text-[var(--color-text-primary)] truncate">{name}</p>
        <div className="flex items-center gap-1.5 mt-0.5">
          <span className="text-[14px] leading-5 font-semibold text-[var(--color-text-primary)]">{price}</span>
          {originalPrice && (
            <span className="text-[13px] leading-[18px] text-[var(--color-text-muted)] line-through">{originalPrice}</span>
          )}
        </div>
      </div>
    </button>
  )
}
