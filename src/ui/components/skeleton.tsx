import { cn } from '@shared/utils/cn'
import type { HTMLAttributes } from 'react'

export interface SkeletonProps extends HTMLAttributes<HTMLDivElement> {
  height?: string | number
  width?: string | number
  rounded?: 'sm' | 'md' | 'full'
}

export function Skeleton({
  height,
  width,
  rounded = 'sm',
  className,
  style,
  ...rest
}: Readonly<SkeletonProps>) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        'animate-pulse bg-[var(--color-border-subtle)]',
        rounded === 'sm' && 'rounded',
        rounded === 'md' && 'rounded-card',
        rounded === 'full' && 'rounded-full',
        className,
      )}
      style={{ height, width, ...style }}
      {...rest}
    />
  )
}
