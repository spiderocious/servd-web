import { useEffect, useState } from 'react'
import { Repeat, Show } from 'meemaw'
import { X } from '@icons'
import { Switch } from '@ui/primitives/switch'

interface SizeOption {
  id: string
  label: string
  price: string
  available: boolean
  note?: string
}

interface SizeToggleDish {
  id: string
  name: string
  meta?: string
  available: boolean
  sizes?: SizeOption[]
  addOns?: SizeOption[]
}

interface SizeToggleDrawerProps {
  dish: SizeToggleDish | null
  onClose: () => void
}

function OptionRow({
  option,
  checked,
  onToggle,
}: Readonly<{ option: SizeOption; checked: boolean; onToggle: (next: boolean) => void }>) {
  return (
    <div className="flex items-center gap-3 px-4 h-[63px] border-t border-[var(--color-border-subtle)] first:border-t-0">
      <div className="flex-1 min-w-0 flex flex-col gap-[2px]">
        <span className="text-[14px] leading-5 font-medium text-[var(--color-text-primary)]">{option.label}</span>
        <span className="text-[12px] leading-4 text-[var(--color-text-muted)]">
          {option.available ? option.price : (option.note ?? 'Unavailable')}
        </span>
      </div>
      <Switch checked={checked} onCheckedChange={onToggle} aria-label={`Toggle ${option.label}`} />
    </div>
  )
}

export function SizeToggleDrawer(props: Readonly<SizeToggleDrawerProps>) {
  if (!props.dish) return null
  return <SizeToggleDrawerContent key={props.dish.id} {...props} dish={props.dish} />
}

function SizeToggleDrawerContent({
  dish,
  onClose,
}: Readonly<{ dish: SizeToggleDish; onClose: () => void }>) {
  const [wholeDishOn, setWholeDishOn] = useState(dish.available)
  const [sizes, setSizes] = useState<SizeOption[]>(dish.sizes ?? [])
  const [addOns, setAddOns] = useState<SizeOption[]>(dish.addOns ?? [])

  useEffect(() => {
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = prev }
  }, [])

  return (
    <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label={`${dish.name} sizes and options`}>
      <div className="absolute inset-0 bg-black/[0.32]" onClick={onClose} aria-hidden="true" />

      <div className="absolute top-0 right-0 h-full w-full max-w-[460px] bg-[var(--color-panel-bg)] shadow-[var(--shadow-2)] flex flex-col">
        {/* Header */}
        <div className="flex items-start gap-3 p-5 border-b border-[var(--color-border-subtle)] shrink-0">
          <div className="flex-1 min-w-0">
            <h2 className="text-[19px] leading-[26px] font-semibold text-[var(--color-text-primary)]">{dish.name}</h2>
            <p className="text-[13px] leading-[18px] text-[var(--color-text-muted)] mt-0.5">
              Turn off just the sizes or add-ons you&rsquo;ve run out of.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="w-8 h-8 flex items-center justify-center rounded-full text-[var(--color-text-muted)] hover:bg-[var(--color-page-bg)] transition-colors shrink-0"
          >
            <X size={18} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 flex flex-col gap-5">
          {/* Whole dish */}
          <div className="rounded-[12px] border border-[var(--color-border-subtle)] overflow-hidden">
            <div className="h-10 px-4 flex items-center bg-[var(--color-page-bg)]">
              <span className="text-[13px] leading-5 font-semibold text-[var(--color-text-primary)]">Whole dish</span>
            </div>
            <div className="flex items-center gap-3 px-4 h-[63px]">
              <div className="flex-1 min-w-0 flex flex-col gap-[2px]">
                <span className="text-[14px] leading-5 font-medium text-[var(--color-text-primary)]">{dish.name}</span>
                <span className="text-[12px] leading-4 text-[var(--color-text-muted)]">{dish.meta ?? 'On Lunch and Dinner menus'}</span>
              </div>
              <Switch checked={wholeDishOn} onCheckedChange={setWholeDishOn} aria-label={`Toggle ${dish.name}`} />
            </div>
          </div>

          {/* Sizes */}
          <Show when={sizes.length > 0}>
            <div className="rounded-[12px] border border-[var(--color-border-subtle)] overflow-hidden">
              <div className="h-10 px-4 flex items-center bg-[var(--color-page-bg)]">
                <span className="text-[13px] leading-5 font-semibold text-[var(--color-text-primary)]">Sizes</span>
              </div>
              <Repeat each={sizes}>
                {(size, i) => (
                  <OptionRow
                    key={size.id}
                    option={size}
                    checked={size.available}
                    onToggle={(next) =>
                      setSizes((prev) => prev.map((s, idx) => (idx === i ? { ...s, available: next } : s)))
                    }
                  />
                )}
              </Repeat>
            </div>
          </Show>

          {/* Add-ons */}
          <Show when={addOns.length > 0}>
            <div className="rounded-[12px] border border-[var(--color-border-subtle)] overflow-hidden">
              <div className="h-10 px-4 flex items-center bg-[var(--color-page-bg)]">
                <span className="text-[13px] leading-5 font-semibold text-[var(--color-text-primary)]">Add-ons</span>
              </div>
              <Repeat each={addOns}>
                {(addOn, i) => (
                  <OptionRow
                    key={addOn.id}
                    option={addOn}
                    checked={addOn.available}
                    onToggle={(next) =>
                      setAddOns((prev) => prev.map((a, idx) => (idx === i ? { ...a, available: next } : a)))
                    }
                  />
                )}
              </Repeat>
            </div>
          </Show>

          <Show when={addOns.length > 0}>
            <p className="text-[12px] leading-4 text-[var(--color-text-muted)]">
              Add-ons are shared. Turning off an add-on takes it off every dish it&rsquo;s on.
            </p>
          </Show>
        </div>
      </div>
    </div>
  )
}
