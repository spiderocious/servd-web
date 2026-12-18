import { Loader2 } from '@icons'
import { cn } from '@shared/utils/cn'
import type { HTMLAttributes } from 'react'

export interface SpinnerProps extends HTMLAttributes<HTMLDivElement> {
  size?: 'sm' | 'md' | 'lg'
}

const sizeMap = { sm: 16, md: 24, lg: 32 } as const

export function Spinner({ size = 'md', className, ...rest }: Readonly<SpinnerProps>) {
  return (
    <div role="status" aria-label="Loading" className={cn('flex items-center justify-center', className)} {...rest}>
      <Loader2 size={sizeMap[size]} className="animate-spin text-[var(--color-brand-primary)]" aria-hidden="true" />
      <span className="sr-only">Loading…</span>
    </div>
  )
}
