import { useEffect, useRef, type ReactNode } from "react";
import { Repeat, Show } from "meemaw";
import { cn } from "@shared/utils/cn";
import { MaskIcon } from "@features/owner/layout/owner-nav";

/* Shared waiter UI pieces (Figma 6006 waiter frames). */

export function PageTitle({
  title,
  subtitle,
  trailing,
}: Readonly<{ title: string; subtitle?: string; trailing?: ReactNode }>) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-[12px]">
      <div className="flex flex-col gap-[2px]">
        <h1 className="text-[28px] font-medium leading-[34px] tracking-[-0.28px] text-[var(--color-text-primary)]">
          {title}
        </h1>
        <Show when={!!subtitle}>
          <p className="text-[13px] leading-[18px] text-[var(--color-text-muted)]">{subtitle}</p>
        </Show>
      </div>
      {trailing}
    </div>
  );
}

export interface ChipItem<T extends string> {
  value: T;
  label: string;
  count?: number;
}

export function FilterChips<T extends string>({
  items,
  value,
  onChange,
  label,
  className,
}: Readonly<{
  items: ChipItem<T>[];
  value: T;
  onChange: (v: T) => void;
  label: string;
  className?: string;
}>) {
  return (
    <div role="tablist" aria-label={label} className={cn("flex flex-wrap gap-[8px]", className)}>
      <Repeat each={items}>
        {(item) => {
          const active = item.value === value;
          return (
            <button
              key={item.value}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => onChange(item.value)}
              className={cn(
                "flex items-center gap-[6px] whitespace-nowrap rounded-full px-[12px] py-[7px] text-[13px] leading-[18px] transition-colors",
                active
                  ? "bg-[var(--color-text-primary)] font-semibold text-[var(--color-page-bg)]"
                  : "border border-[var(--color-border-subtle)] bg-[var(--color-panel-bg)] font-medium text-[var(--color-text-primary)] hover:bg-[var(--color-page-bg)]",
              )}
            >
              {item.label}
              <Show when={item.count !== undefined}>
                <span
                  className={cn(
                    "rounded-full px-[6px] text-[11px] font-semibold leading-[16px]",
                    active
                      ? "bg-[var(--color-page-bg)] text-[var(--color-text-primary)]"
                      : "bg-[var(--color-nav-item-active)] text-[var(--color-text-muted)]",
                  )}
                >
                  {item.count}
                </span>
              </Show>
            </button>
          );
        }}
      </Repeat>
    </div>
  );
}

export function SectionLabel({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <h2 className="text-[11px] font-semibold uppercase leading-[16px] tracking-[0.6px] text-[var(--color-text-muted)]">
      {children}
    </h2>
  );
}

type BtnTone = "brand" | "go" | "outline";

const BTN: Record<BtnTone, string> = {
  brand: "bg-[var(--color-brand-primary)] text-white hover:bg-[var(--color-brand-primary-hover)]",
  go: "bg-[var(--color-w-go)] text-white hover:brightness-95",
  outline:
    "border border-[var(--color-border-subtle)] bg-[var(--color-panel-bg)] text-[var(--color-text-primary)] hover:bg-[var(--color-page-bg)]",
};

export function PillButton({
  tone,
  icon,
  iconMask,
  children,
  onClick,
  className,
  size = 15,
  type = "button",
}: Readonly<{
  tone: BtnTone;
  /** Coloured Figma asset drawn as-is. */
  icon?: string;
  /** Monochrome Figma asset drawn in the text colour. */
  iconMask?: string;
  children: ReactNode;
  onClick?: () => void;
  className?: string;
  size?: 14 | 15;
  type?: "button" | "submit";
}>) {
  return (
    <button
      type={type}
      onClick={onClick}
      className={cn(
        "flex items-center justify-center gap-[8px] whitespace-nowrap rounded-full px-[18px] py-[12px] font-semibold leading-[20px] transition-[background-color,filter] active:scale-[0.98] motion-reduce:active:scale-100",
        size === 15 ? "text-[15px]" : "text-[14px]",
        BTN[tone],
        className,
      )}
    >
      <Show when={!!icon}>
        <img src={icon} alt="" width={16} height={16} className="size-[16px] shrink-0" />
      </Show>
      <Show when={!!iconMask}>
        <MaskIcon src={iconMask ?? ""} size={16} />
      </Show>
      {children}
    </button>
  );
}

/** Coloured table tile: "TABLE / 9" (Figma 52px tile). */
export function TableTile({
  label,
  number,
  tone,
}: Readonly<{ label: string; number: string; tone: "brand" | "warning" | "positive" }>) {
  const cls = {
    brand: "bg-[var(--color-badge-bg)] text-[var(--color-brand-primary)]",
    warning: "bg-[var(--color-warning-bg)] text-[var(--color-passed-fg)]",
    positive: "bg-[var(--color-positive-bg)] text-[var(--color-done-fg)]",
  }[tone];
  return (
    <span
      className={cn(
        "flex size-[52px] shrink-0 flex-col items-center justify-center rounded-[12px] font-semibold",
        cls,
      )}
    >
      <span className="text-[9px] uppercase leading-[12px] tracking-[0.6px]">{label}</span>
      <span className="text-[20px] leading-[24px]">{number}</span>
    </span>
  );
}

export interface SummaryStat {
  value: string;
  label: string;
}

export function TodaySummary({ stats, className }: Readonly<{ stats: SummaryStat[]; className?: string }>) {
  return (
    <div
      className={cn(
        "flex gap-[12px] rounded-[14px] border border-[var(--color-border-subtle)] bg-[var(--color-panel-bg)] px-[16px] py-[14px]",
        className,
      )}
    >
      <Repeat each={stats}>
        {(s) => (
          <div key={s.label} className="flex flex-1 flex-col">
            <span className="text-[18px] font-semibold leading-[24px] text-[var(--color-text-primary)]">
              {s.value}
            </span>
            <span className="text-[12px] leading-[16px] text-[var(--color-text-muted)]">{s.label}</span>
          </div>
        )}
      </Repeat>
    </div>
  );
}

/** 2×2 shift stats card ("This shift" / "Tonight"). */
export function ShiftSummaryCard({
  title,
  range,
  stats,
}: Readonly<{ title: string; range: string; stats: SummaryStat[] }>) {
  return (
    <section className="w-full overflow-hidden rounded-[16px] border border-[var(--color-border-subtle)] bg-[var(--color-panel-bg)]">
      <div className="flex items-start justify-between px-[14px] pb-[4px] pt-[12px]">
        <h2 className="text-[13px] font-semibold leading-[18px] text-[var(--color-text-primary)]">{title}</h2>
        <span className="text-[12px] leading-[16px] text-[var(--color-text-muted)]">{range}</span>
      </div>
      <div className="grid grid-cols-2">
        <Repeat each={stats}>
          {(s) => (
            <div key={s.label} className="flex min-w-0 flex-col gap-[2px] px-[14px] py-[12px]">
              <span className="truncate text-[22px] font-semibold leading-[28px] text-[var(--color-text-primary)]">
                {s.value}
              </span>
              <span className="truncate text-[12px] leading-[16px] text-[var(--color-text-muted)]">{s.label}</span>
            </div>
          )}
        </Repeat>
      </div>
    </section>
  );
}

/**
 * Centred dialog at md+ (Figma "Dialog", scrim #0d0d1473) and a bottom sheet with a handle below md.
 */
export function WaiterModal({
  open,
  onClose,
  label,
  width = 460,
  children,
}: Readonly<{
  open: boolean;
  onClose: () => void;
  label: string;
  width?: 420 | 460 | 520;
  children: ReactNode;
}>) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const prev = document.activeElement as HTMLElement | null;
    ref.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
      prev?.focus?.();
    };
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={label}
      className="fixed inset-0 z-[160] flex items-end justify-center md:items-center md:p-[24px]"
    >
      <button
        type="button"
        aria-label="Close"
        tabIndex={-1}
        onClick={onClose}
        className="absolute inset-0 bg-[var(--color-w-scrim)] animate-[menu-fade-in_160ms_ease-out]"
      />
      <div
        ref={ref}
        tabIndex={-1}
        style={{ ["--w" as string]: `${width}px` }}
        className={cn(
          "relative flex max-h-[92dvh] w-full flex-col gap-[14px] overflow-y-auto bg-[var(--color-panel-bg)] outline-none",
          "rounded-t-[24px] px-[16px] pb-[max(24px,env(safe-area-inset-bottom))] pt-[10px] animate-[menu-sheet-in_240ms_cubic-bezier(0.32,0.72,0,1)]",
          "md:w-[var(--w)] md:rounded-[20px] md:p-[24px] md:animate-[menu-pop-in_180ms_ease-out]",
          "motion-reduce:animate-none",
        )}
      >
        <span
          aria-hidden="true"
          className="mx-auto mb-[6px] h-[4px] w-[36px] shrink-0 rounded-full bg-[var(--color-border-subtle)] md:hidden"
        />
        {children}
      </div>
    </div>
  );
}

export function ModalTitle({ children, sub }: Readonly<{ children: ReactNode; sub?: ReactNode }>) {
  return (
    <>
      <h2 className="text-[20px] font-semibold leading-[26px] text-[var(--color-text-primary)]">{children}</h2>
      <Show when={!!sub}>
        <p className="text-[14px] leading-[20px] text-[var(--color-text-muted)]">{sub}</p>
      </Show>
    </>
  );
}
