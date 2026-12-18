import { X, ChevronDown, Minus, Plus } from '@icons'
import { Button } from '@ui/primitives/button'
import { cn } from '@shared/utils/cn'
import { Show } from 'meemaw'
import type { ReactNode } from 'react'

interface VariationGroup {
  label: string
  required?: boolean
}

interface ItemDetailSheetProps {
  name: string
  price: string
  imageUrl?: string
  variations?: VariationGroup[]
  quantity: number
  onQuantityChange: (qty: number) => void
  onAddToCart?: () => void
  onClose?: () => void
  className?: string
  children?: ReactNode
}

export function ItemDetailSheet({
  name,
  price,
  imageUrl,
  variations = [],
  quantity,
  onQuantityChange,
  onAddToCart,
  onClose,
  className,
  children,
}: Readonly<ItemDetailSheetProps>) {
  return (
    <div
      className={cn(
        'flex flex-col bg-[var(--color-panel-bg)] rounded-t-[var(--radius-drawer)] overflow-hidden',
        className,
      )}
    >
      {/* Category pills / close row */}
      <div className="flex items-center justify-between gap-3 px-4 pt-4 pb-3">
        <div className="flex items-center gap-2">
          {children}
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="w-9 h-9 flex items-center justify-center rounded-full bg-[var(--color-page-bg)] text-[var(--color-text-primary)] hover:bg-[var(--color-border-subtle)] transition-colors ml-auto"
        >
          <X size={18} />
        </button>
      </div>

      {/* Item image */}
      <div className="mx-4 aspect-[4/3] rounded-[var(--radius-card)] bg-[var(--color-page-bg)] overflow-hidden flex items-center justify-center">
        <Show when={!!imageUrl}>
          <img src={imageUrl} alt={name} className="w-full h-full object-cover" />
        </Show>
        <Show when={!imageUrl}>
          <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="text-[var(--color-text-disabled)]">
            <path d="M3 11h18M12 3v18M6.5 3C6.5 7 5 9 3 11M17.5 3C17.5 7 19 9 21 11" />
          </svg>
        </Show>
      </div>

      {/* Name & price */}
      <div className="px-4 pt-4 pb-3">
        <h2
          className="text-[20px] leading-6 font-bold uppercase tracking-wide text-[var(--color-text-primary)]"
          style={{ fontFamily: 'var(--font-display)' }}
        >
          {name}
        </h2>
        <p className="text-[15px] leading-5 text-[var(--color-text-primary)] mt-1">{price}</p>
      </div>

      {/* Variation groups */}
      <Show when={variations.length > 0}>
        <div className="flex flex-col mx-4 mb-3 border border-[var(--color-border-subtle)] rounded-[var(--radius-card)] divide-y divide-[var(--color-border-subtle)]">
          {variations.map((v) => (
            <button
              key={v.label}
              type="button"
              className="flex items-center justify-between px-4 py-3 text-left hover:bg-[var(--color-page-bg)] transition-colors"
            >
              <div>
                <p className="text-[15px] leading-5 font-medium text-[var(--color-text-primary)]">{v.label}</p>
                {v.required !== undefined && (
                  <p className="text-[13px] leading-[18px] text-[var(--color-text-muted)]">
                    {v.required ? 'Required' : 'Optional'}
                  </p>
                )}
              </div>
              <ChevronDown size={18} className="text-[var(--color-text-muted)]" />
            </button>
          ))}
        </div>
      </Show>

      {/* Quantity + CTA */}
      <div className="flex items-center gap-3 px-4 pb-6 pt-2">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => onQuantityChange(Math.max(1, quantity - 1))}
            aria-label="Decrease"
            className="w-9 h-9 flex items-center justify-center rounded-full border border-[var(--color-border-subtle)] text-[var(--color-text-primary)] hover:bg-[var(--color-page-bg)] transition-colors"
          >
            <Minus size={16} />
          </button>
          <span className="text-[16px] leading-6 font-semibold w-5 text-center text-[var(--color-text-primary)]">{quantity}</span>
          <button
            type="button"
            onClick={() => onQuantityChange(quantity + 1)}
            aria-label="Increase"
            className="w-9 h-9 flex items-center justify-center rounded-full bg-[var(--color-brand-primary)] text-white hover:bg-[var(--color-brand-primary-hover)] transition-colors"
          >
            <Plus size={16} />
          </button>
        </div>
        <Button variant="secondary" className="flex-1" onClick={onAddToCart}>
          Add to cart
        </Button>
      </div>
    </div>
  )
}
