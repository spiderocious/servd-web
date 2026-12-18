import { useState } from 'react'
import { Show } from 'meemaw'
import { X, AlertTriangle, UtensilsCrossed } from '@icons'
import { cn } from '@shared/utils/cn'

type HowLong = 'today' | 'until_time' | 'unavailable'
type Scope = 'whole' | 'small' | 'medium' | 'large'

interface TakeoffDish {
  id: string
  name: string
}

interface TakeoffModalProps {
  dish: TakeoffDish | null
  onClose: () => void
  onConfirm: (status: 'sold_out' | 'unavailable', note?: string) => void
}

const HOW_LONG_OPTIONS: { id: HowLong; label: string; description: string }[] = [
  { id: 'today', label: 'Sold out for today', description: 'Comes back on its own tomorrow at 11:00 am, when you open.' },
  { id: 'until_time', label: 'Sold out until a time', description: 'Comes back on its own later today.' },
  { id: 'unavailable', label: 'Unavailable', description: 'Stays off until someone in the kitchen turns it back on.' },
]

const SCOPE_OPTIONS: { id: Scope; label: string }[] = [
  { id: 'whole', label: 'Whole dish' },
  { id: 'small', label: 'Small only' },
  { id: 'medium', label: 'Medium only' },
  { id: 'large', label: 'Large only' },
]

export function TakeoffModal(props: Readonly<TakeoffModalProps>) {
  if (!props.dish) return null
  return <TakeoffModalContent key={props.dish.id} {...props} dish={props.dish} />
}

function TakeoffModalContent({
  dish,
  onClose,
  onConfirm,
}: Readonly<{ dish: TakeoffDish; onClose: () => void; onConfirm: TakeoffModalProps['onConfirm'] }>) {
  const [howLong, setHowLong] = useState<HowLong>('today')
  const [untilTime, setUntilTime] = useState('6:00 pm')
  const [scope, setScope] = useState<Scope>('whole')

  function handleConfirm() {
    if (!dish) return
    const status = howLong === 'unavailable' ? 'unavailable' : 'sold_out'
    const note =
      howLong === 'today'
        ? 'Sold out for today · back tomorrow at 11:00 am'
        : howLong === 'until_time'
          ? `Sold out until ${untilTime}`
          : 'Unavailable until someone turns it back on'
    onConfirm(status, note)
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true">
      <div className="absolute inset-0 bg-black/[0.32]" onClick={onClose} aria-hidden="true" />

      <div className="relative z-10 w-full max-w-[560px] max-h-[90vh] overflow-y-auto bg-[var(--color-panel-bg)] rounded-[16px] shadow-[var(--shadow-2)] p-6 flex flex-col gap-6">
        {/* Header */}
        <div className="flex items-start gap-3">
          <div className="w-12 h-12 rounded-[12px] bg-[var(--color-negative-bg)] flex items-center justify-center shrink-0">
            <UtensilsCrossed size={22} className="text-[var(--color-negative-fg)]" aria-hidden="true" />
          </div>
          <div className="flex-1 min-w-0 pt-px">
            <h2 className="text-[19px] leading-[26px] font-semibold text-[var(--color-text-primary)]">
              Take {dish.name} off the menu?
            </h2>
            <p className="text-[13px] leading-[18px] text-[var(--color-text-muted)] mt-0.5">
              Guests and waiters stop seeing it straight away.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="w-8 h-8 flex items-center justify-center rounded-full text-[var(--color-text-muted)] hover:bg-[var(--color-page-bg)] transition-colors shrink-0"
          >
            <X size={16} />
          </button>
        </div>

        {/* How long for */}
        <div className="flex flex-col gap-3">
          <span className="text-[14px] leading-5 font-medium text-[var(--color-text-primary)]">How long for</span>
          <div className="flex flex-col gap-2" role="radiogroup" aria-label="How long for">
            {HOW_LONG_OPTIONS.map((opt) => (
              <label
                key={opt.id}
                className={cn(
                  'flex items-start gap-3 p-4 rounded-[12px] border cursor-pointer transition-colors',
                  howLong === opt.id
                    ? 'border-[var(--color-brand-primary)] bg-[var(--color-brand-primary-muted)]'
                    : 'border-[var(--color-border-subtle)] hover:bg-[var(--color-page-bg)]',
                )}
              >
                <input
                  type="radio"
                  name="how-long"
                  className="mt-1 accent-[var(--color-brand-primary)]"
                  checked={howLong === opt.id}
                  onChange={() => setHowLong(opt.id)}
                />
                <div className="flex-1 min-w-0 flex items-center justify-between gap-3 flex-wrap">
                  <div>
                    <p className="text-[14px] leading-5 font-medium text-[var(--color-text-primary)]">{opt.label}</p>
                    <p className="text-[13px] leading-[18px] text-[var(--color-text-muted)]">{opt.description}</p>
                  </div>
                  <Show when={opt.id === 'until_time'}>
                    <input
                      type="text"
                      value={untilTime}
                      onChange={(e) => setUntilTime(e.target.value)}
                      onClick={(e) => e.stopPropagation()}
                      className="w-[83px] h-9 px-2 rounded-[8px] border border-[var(--color-border-subtle)] text-[13px] text-center text-[var(--color-text-primary)] bg-[var(--color-panel-bg)]"
                    />
                  </Show>
                </div>
              </label>
            ))}
          </div>
        </div>

        {/* What's off */}
        <div className="flex flex-col gap-3">
          <span className="text-[14px] leading-5 font-medium text-[var(--color-text-primary)]">What&rsquo;s off</span>
          <div className="flex items-center gap-2 flex-wrap">
            {SCOPE_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setScope(opt.id)}
                className={cn(
                  'h-[38px] px-3.5 rounded-pill text-[14px] leading-5 font-medium transition-colors',
                  scope === opt.id
                    ? 'bg-[var(--color-text-primary)] text-white'
                    : 'bg-[var(--color-page-bg)] text-[var(--color-text-primary)] hover:bg-[var(--color-border-subtle)]',
                )}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Open orders notice */}
        <div className="flex items-start gap-3 p-3.5 rounded-[12px] bg-[var(--color-warning-bg)]">
          <AlertTriangle size={18} className="shrink-0 mt-px text-[var(--color-warning-fg)]" aria-hidden="true" />
          <p className="text-[13px] leading-[18px] text-[var(--color-warning-fg)]">
            1 open order still includes this dish: Table 4, ready at the pass. It stays on the board, so nothing changes for Tunde&rsquo;s guests.
          </p>
        </div>

        {/* Footer */}
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 h-12 rounded-pill border border-[var(--color-border-subtle)] text-[15px] leading-5 font-semibold text-[var(--color-text-primary)] hover:bg-[var(--color-page-bg)] transition-colors"
          >
            Keep it on
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            className="flex-1 h-12 rounded-pill bg-[var(--color-negative-solid)] text-[15px] leading-5 font-semibold text-white hover:brightness-95 transition-[filter]"
          >
            Mark sold out
          </button>
        </div>
      </div>
    </div>
  )
}
