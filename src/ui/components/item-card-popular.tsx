import { Clock } from '@icons'
import { cn } from '@shared/utils/cn'

interface ItemCardPopularProps {
  name: string
  price: string
  prepTime?: string
  imageUrl?: string
  onClick?: () => void
  className?: string
}

export function ItemCardPopular({
  name,
  price,
  prepTime,
  imageUrl,
  onClick,
  className,
}: Readonly<ItemCardPopularProps>) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn('flex flex-col w-full text-left bg-[var(--color-panel-bg)] rounded-[var(--radius-card)] overflow-hidden border border-[var(--color-border-subtle)]', className)}
    >
      {/* Image */}
      <div className="relative w-full aspect-[4/3] bg-[var(--color-page-bg)] overflow-hidden">
        {imageUrl ? (
          <img src={imageUrl} alt={name} className="w-full h-full object-cover" />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-[var(--color-border-subtle)]">
            <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
              <path d="M3 11h18M12 3v18M6.5 3C6.5 7 5 9 3 11M17.5 3C17.5 7 19 9 21 11" />
            </svg>
          </div>
        )}
      </div>

      {/* Info */}
      <div className="p-3">
        <p
          className="text-[18px] leading-[22px] font-bold uppercase tracking-wide text-[var(--color-text-primary)]"
          style={{ fontFamily: 'var(--font-display)' }}
        >
          {name}
        </p>
        <div className="flex items-center gap-2 mt-1">
          <span className="text-[14px] leading-5 text-[var(--color-text-primary)]">{price}</span>
          {prepTime && (
            <>
              <span className="text-[var(--color-border-subtle)]">·</span>
              <span className="flex items-center gap-1 text-[13px] text-[var(--color-text-muted)]">
                <Clock size={13} />
                {prepTime}
              </span>
            </>
          )}
        </div>
      </div>
    </button>
  )
}
