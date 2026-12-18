import { Eye, Pencil } from '@icons'
import { cn } from '@shared/utils/cn'

interface CartBarProps {
  orderCount: number
  onView?: () => void
  onEdit?: () => void
  onCheckout?: () => void
  className?: string
}

export function CartBar({
  orderCount,
  onView,
  onEdit,
  onCheckout,
  className,
}: Readonly<CartBarProps>) {
  return (
    <div
      className={cn(
        'fixed bottom-4 inset-x-4 z-50 flex items-center gap-3 h-14 px-4 bg-[#1c1c1e] rounded-pill shadow-[var(--shadow-2)]',
        className,
      )}
    >
      <span className="flex-1 text-[15px] leading-5 font-medium text-white">
        {orderCount} {orderCount === 1 ? 'order' : 'orders'}
      </span>

      <div className="flex items-center gap-1">
        <button
          type="button"
          onClick={onView}
          aria-label="View cart"
          className="w-9 h-9 flex items-center justify-center rounded-full text-white hover:bg-white/10 transition-colors"
        >
          <Eye size={18} />
        </button>
        <button
          type="button"
          onClick={onEdit}
          aria-label="Edit cart"
          className="w-9 h-9 flex items-center justify-center rounded-full text-white hover:bg-white/10 transition-colors"
        >
          <Pencil size={18} />
        </button>
      </div>

      <button
        type="button"
        onClick={onCheckout}
        className="inline-flex items-center h-10 px-5 rounded-pill bg-white text-[var(--color-brand-primary)] text-[14px] font-semibold transition-opacity hover:opacity-90"
      >
        Checkout
      </button>
    </div>
  )
}
