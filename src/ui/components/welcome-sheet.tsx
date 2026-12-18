import { MapPin } from '@icons'
import { Button } from '@ui/primitives/button'
import { cn } from '@shared/utils/cn'

interface WelcomeSheetProps {
  restaurantName: string
  description?: string
  locationName?: string
  locationAddress?: string
  onContinue?: () => void
  className?: string
}

export function WelcomeSheet({
  restaurantName,
  description = 'You can check out the menu, add what you want to eat and checkout all from here',
  locationName,
  locationAddress,
  onContinue,
  className,
}: Readonly<WelcomeSheetProps>) {
  return (
    <div
      className={cn(
        'flex flex-col bg-[var(--color-panel-bg)] rounded-t-[var(--radius-drawer)] px-5 pb-8 pt-6',
        className,
      )}
    >
      {/* Illustrated bowl — decorative placeholder */}
      <div className="flex justify-center mb-5">
        <div className="w-[140px] h-[140px] relative flex items-center justify-center">
          <div className="w-[100px] h-[70px] rounded-full bg-[var(--color-brand-primary)] opacity-90" />
          <div className="absolute top-2 left-1/2 -translate-x-1/2 flex gap-1">
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                className="w-0.5 h-6 rounded-full bg-[var(--color-brand-primary)] opacity-50"
                style={{ transform: `rotate(${(i - 1) * 15}deg)` }}
              />
            ))}
          </div>
        </div>
      </div>

      {/* Title */}
      <h2
        className="text-[22px] leading-7 font-bold uppercase tracking-wide text-[var(--color-text-primary)] mb-2"
        style={{ fontFamily: 'var(--font-display)' }}
      >
        Welcome to the {restaurantName}
      </h2>
      <p className="text-[14px] leading-5 text-[var(--color-text-muted)] mb-4">{description}</p>

      {/* Location */}
      {locationAddress && (
        <div className="flex items-start gap-2 p-3 bg-[var(--color-page-bg)] rounded-lg mb-5">
          <MapPin size={16} className="mt-0.5 shrink-0 text-[var(--color-text-muted)]" />
          <div>
            {locationName && (
              <p className="text-[13px] leading-[18px] font-semibold text-[var(--color-text-primary)] uppercase tracking-wide">
                Your current location
              </p>
            )}
            <p className="text-[13px] leading-[18px] text-[var(--color-text-muted)]">{locationAddress}</p>
          </div>
        </div>
      )}

      <Button variant="primary" fullWidth onClick={onContinue}>
        Continue
      </Button>
    </div>
  )
}
