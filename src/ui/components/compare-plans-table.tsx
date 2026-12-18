import { Repeat } from 'meemaw'
import { Check, X } from '@icons'
import { cn } from '@shared/utils/cn'

interface CompareRow {
  label: string
  starter: boolean
  pro: boolean
  business: boolean
}

interface ComparePlansTableProps {
  rows: CompareRow[]
  className?: string
}

function Cell({ included }: Readonly<{ included: boolean }>) {
  return (
    <div className="flex h-5 w-full items-center justify-center">
      {included ? (
        <Check size={18} className="text-[var(--color-positive-fg)]" />
      ) : (
        <X size={16} className="text-[var(--color-text-disabled)]" />
      )}
    </div>
  )
}

export function ComparePlansTable({ rows, className }: Readonly<ComparePlansTableProps>) {
  return (
    <div className={cn('w-full rounded-[12px] border border-[var(--color-border-subtle)] bg-[var(--color-panel-bg)] overflow-hidden', className)}>
      <div className="flex items-center py-[12px] pl-[20px] border-b border-[var(--color-border-subtle)]">
        <div className="flex-1" />
        <span className="w-[33%] max-w-[210px] text-center text-[14px] leading-5 text-[var(--color-text-muted)] tracking-[-0.056px]">Starter</span>
        <span className="w-[33%] max-w-[210px] text-center text-[14px] leading-5 text-[var(--color-text-muted)] tracking-[-0.056px]">Pro</span>
        <span className="w-[33%] max-w-[208px] text-center text-[14px] leading-5 text-[var(--color-text-muted)] tracking-[-0.056px]">Business</span>
      </div>
      <Repeat each={rows}>
        {(row, i) => (
          <div
            key={row.label}
            className={cn(
              'flex items-center py-[12px] pl-[20px]',
              i < rows.length - 1 && 'border-b border-[var(--color-border-subtle)]',
            )}
          >
            <span className="flex-1 text-[14px] leading-5 text-[var(--color-text-primary)] tracking-[-0.056px] pr-4">
              {row.label}
            </span>
            <span className="w-[33%] max-w-[210px]"><Cell included={row.starter} /></span>
            <span className="w-[33%] max-w-[210px]"><Cell included={row.pro} /></span>
            <span className="w-[33%] max-w-[208px]"><Cell included={row.business} /></span>
          </div>
        )}
      </Repeat>
    </div>
  )
}
