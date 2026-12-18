import { cn } from '@shared/utils/cn'
import { useRef, type ChangeEvent, type KeyboardEvent, type ClipboardEvent } from 'react'

export interface OtpInputProps {
  length?: number
  value: string
  onChange: (value: string) => void
  disabled?: boolean
  error?: string
  className?: string
}

export function OtpInput({
  length = 6,
  value,
  onChange,
  disabled = false,
  error,
  className,
}: Readonly<OtpInputProps>) {
  const inputsRef = useRef<(HTMLInputElement | null)[]>([])

  const digits = Array.from({ length }, (_, i) => value[i] ?? '')

  function focusNext(index: number) {
    if (index < length - 1) {
      inputsRef.current[index + 1]?.focus()
    }
  }

  function focusPrev(index: number) {
    if (index > 0) {
      inputsRef.current[index - 1]?.focus()
    }
  }

  function handleChange(index: number, e: ChangeEvent<HTMLInputElement>) {
    const char = e.target.value.replace(/\D/g, '').slice(-1)
    const next = digits.slice()
    next[index] = char
    const joined = next.join('').replace(/\s/g, '')
    onChange(joined)
    if (char) focusNext(index)
  }

  function handleKeyDown(index: number, e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Backspace') {
      if (!digits[index]) {
        focusPrev(index)
      } else {
        const next = digits.slice()
        next[index] = ''
        onChange(next.join(''))
      }
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault()
      focusPrev(index)
    } else if (e.key === 'ArrowRight') {
      e.preventDefault()
      focusNext(index)
    }
  }

  function handlePaste(e: ClipboardEvent<HTMLInputElement>) {
    e.preventDefault()
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, length)
    onChange(pasted)
    const nextIndex = Math.min(pasted.length, length - 1)
    inputsRef.current[nextIndex]?.focus()
  }

  return (
    <div
      role="group"
      aria-label="One-time code"
      className={cn('flex gap-[8px] md:gap-[10px] w-full', className)}
    >
      {/* Hidden field for autocomplete="one-time-code" */}
      <input
        type="text"
        inputMode="numeric"
        autoComplete="one-time-code"
        value={value}
        onChange={() => undefined}
        className="sr-only"
        aria-hidden="true"
        tabIndex={-1}
      />
      {digits.map((digit, i) => (
        <input
          key={i}
          ref={(el) => { inputsRef.current[i] = el }}
          type="text"
          inputMode="numeric"
          pattern="[0-9]*"
          maxLength={1}
          value={digit.trim()}
          disabled={disabled}
          aria-label={`Digit ${i + 1} of ${length}`}
          aria-invalid={error ? true : undefined}
          onChange={(e) => handleChange(i, e)}
          onKeyDown={(e) => handleKeyDown(i, e)}
          onPaste={handlePaste}
          onFocus={(e) => e.target.select()}
          className={cn(
            'flex-1 min-w-0 h-[56px] md:h-[64px] text-center text-[26px] leading-[32px] font-medium rounded-[12px]',
            'bg-[var(--color-panel-bg)] border',
            'transition-colors outline-none',
            'disabled:opacity-50 disabled:cursor-not-allowed',
            error
              ? 'border-[var(--color-negative-fg)]'
              : 'border-[var(--color-border-subtle)] focus:border-2 focus:border-[var(--color-brand-primary)] focus:caret-[var(--color-brand-primary)]',
          )}
        />
      ))}
    </div>
  )
}
