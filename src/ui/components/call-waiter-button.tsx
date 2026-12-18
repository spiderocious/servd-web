import { Bell } from '@icons'
import { cn } from '@shared/utils/cn'

interface CallWaiterButtonProps {
  onClick?: () => void
  className?: string
}

export function CallWaiterButton({
  onClick,
  className,
}: Readonly<CallWaiterButtonProps>) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'inline-flex items-center gap-2 h-11 px-5 rounded-pill bg-[var(--color-brand-primary)] text-white text-[15px] font-semibold leading-5 hover:bg-[var(--color-brand-primary-hover)] transition-colors shadow-[var(--shadow-1)]',
        className,
      )}
    >
      <Bell size={16} />
      Call waiter
    </button>
  )
}
