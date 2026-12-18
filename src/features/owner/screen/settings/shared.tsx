import { useEffect, useRef } from "react";
import type {
  ButtonHTMLAttributes,
  InputHTMLAttributes,
  ReactNode,
  SelectHTMLAttributes,
  TextareaHTMLAttributes,
} from "react";
import { createPortal } from "react-dom";
import { cn } from "@shared/utils/cn";
import { Switch } from "@ui/primitives/switch";
import chevron18 from "@ui/assets/settings/chevron-18.svg";
import chevron16 from "@ui/assets/settings/chevron-16.svg";
import checkTick from "@ui/assets/settings/check-tick.svg";
import closeIcon from "@ui/assets/settings/close-24.svg";
import close22 from "@ui/assets/settings/close-22.svg";
import close20 from "@ui/assets/settings/close-20.svg";

/* ── Text styles ─────────────────────────────────────────── */

export const T = {
  title:
    "text-[16px] leading-[24px] font-medium tracking-[-0.096px] text-[var(--color-text-primary)]",
  label:
    "text-[15px] leading-[20px] tracking-[-0.06px] text-[var(--color-text-primary)]",
  body: "text-[14px] leading-[20px] tracking-[-0.056px] text-[var(--color-text-primary)]",
  bodyMuted:
    "text-[14px] leading-[20px] tracking-[-0.056px] text-[var(--color-text-muted)]",
  small:
    "text-[13px] leading-[18px] tracking-[-0.026px] text-[var(--color-text-muted)]",
  fieldLabel:
    "text-[14px] leading-[20px] font-medium tracking-[-0.056px] text-[var(--color-text-primary)]",
};

/* ── Section (dashed top border, about column + controls) ── */

export function Section({
  title,
  description,
  children,
  stacked = false,
  className,
}: {
  title: string;
  description?: ReactNode;
  children: ReactNode;
  stacked?: boolean;
  className?: string;
}) {
  return (
    <section
      className={cn(
        "flex w-full border-t border-dashed border-[var(--color-border-subtle)] py-[28px]",
        stacked
          ? "flex-col gap-[24px]"
          : "flex-col gap-[16px] lg:flex-row lg:items-start lg:gap-[48px]",
        className,
      )}
    >
      <div className="flex w-full shrink-0 flex-col gap-[6px] lg:w-[300px]">
        <h2 className={T.title}>{title}</h2>
        {description ? <p className={T.small}>{description}</p> : null}
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-[16px]">{children}</div>
    </section>
  );
}

/* ── Fields ──────────────────────────────────────────────── */

export function Field({
  label,
  optional,
  hint,
  htmlFor,
  children,
  className,
}: {
  label: string;
  optional?: boolean;
  hint?: string;
  htmlFor?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex min-w-0 flex-col gap-[6px]", className)}>
      <label htmlFor={htmlFor} className="flex items-center gap-[6px]">
        <span className={T.fieldLabel}>{label}</span>
        {optional ? <span className={T.small}>(optional)</span> : null}
      </label>
      {children}
      {hint ? (
        <p className={cn(T.small, "whitespace-pre")}>{`↳  ${hint}`}</p>
      ) : null}
    </div>
  );
}

export function FieldRow({ children }: { children: ReactNode }) {
  return (
    <div className="flex w-full flex-col gap-[12px] sm:flex-row sm:items-start sm:[&>*]:flex-1">
      {children}
    </div>
  );
}

const inputBase =
  "w-full rounded-[8px] border border-[var(--color-border-subtle)] bg-[var(--color-panel-bg)] px-[12px] text-[14px] leading-[20px] tracking-[-0.056px] text-[var(--color-text-primary)] outline-none transition-colors placeholder:text-[var(--color-text-muted)] focus:border-[1.5px] focus:border-[var(--color-brand-primary)] focus:px-[11.5px]";

export function TextInput({
  className,
  ...props
}: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      type="text"
      {...props}
      className={cn(inputBase, "h-[40px]", className)}
    />
  );
}

export function TextArea({
  className,
  ...props
}: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      {...props}
      className={cn(inputBase, "h-[64px] resize-none pt-[10px]", className)}
    />
  );
}

/** Full-width form select (h40, 18px chevron). */
export function SelectInput({
  className,
  children,
  ...props
}: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <div className="relative w-full">
      <select
        {...props}
        className={cn(
          inputBase,
          "h-[40px] cursor-pointer appearance-none pr-[38px]",
          className,
        )}
      >
        {children}
      </select>
      <img
        src={chevron18}
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute right-[12px] top-1/2 size-[18px] -translate-y-1/2"
      />
    </div>
  );
}

/** Compact pill-ish select used inside toggle rows (px14 py9, 16px chevron). */
export function InlineSelect({
  className,
  children,
  ...props
}: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <div className="relative shrink-0">
      <select
        {...props}
        className={cn(
          "h-[40px] cursor-pointer appearance-none rounded-[8px] border border-[var(--color-border-subtle)] bg-[var(--color-panel-bg)] pl-[14px] pr-[38px] text-[14px] font-medium leading-[20px] tracking-[-0.056px] text-[var(--color-text-primary)] outline-none focus-visible:border-[var(--color-brand-primary)]",
          className,
        )}
      >
        {children}
      </select>
      <img
        src={chevron16}
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute right-[14px] top-1/2 size-[16px] -translate-y-1/2"
      />
    </div>
  );
}

/* ── Buttons ─────────────────────────────────────────────── */

type PillVariant = "primary" | "outline" | "danger";

export function PillButton({
  variant = "outline",
  className,
  type = "button",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: PillVariant }) {
  return (
    <button
      type={type}
      {...props}
      className={cn(
        "inline-flex shrink-0 items-center justify-center gap-[6px] whitespace-pre rounded-full px-[14px] py-[9px] text-[14px] font-medium leading-[20px] tracking-[-0.056px] transition-colors disabled:cursor-not-allowed disabled:opacity-50",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-border-focus)] focus-visible:ring-offset-2",
        variant === "primary" &&
          "bg-[var(--color-brand-primary)] text-white hover:bg-[var(--color-brand-primary-hover)]",
        variant === "outline" &&
          "border border-[var(--color-border-subtle)] bg-[var(--color-panel-bg)] text-[var(--color-text-primary)] hover:bg-[var(--color-page-bg)]",
        variant === "danger" &&
          "bg-[var(--color-text-danger)] text-white hover:opacity-90",
        className,
      )}
    />
  );
}

export function FormActions({
  onCancel,
  onSave,
  saveLabel = "Save changes",
  disabled,
}: {
  onCancel: () => void;
  onSave: () => void;
  saveLabel?: string;
  disabled?: boolean;
}) {
  return (
    <div className="flex w-full justify-end gap-[10px] border-t border-[var(--color-border-subtle)] pt-[24px]">
      <PillButton onClick={onCancel} disabled={disabled}>
        Cancel
      </PillButton>
      <PillButton variant="primary" onClick={onSave} disabled={disabled}>
        {saveLabel}
      </PillButton>
    </div>
  );
}

/* ── Toggle card ─────────────────────────────────────────── */

export function ToggleCard({ children }: { children: ReactNode }) {
  return (
    <div className="flex w-full flex-col overflow-hidden rounded-[12px] border border-[var(--color-border-subtle)] bg-[var(--color-panel-bg)] [&>*+*]:border-t [&>*+*]:border-[var(--color-border-subtle)]">
      {children}
    </div>
  );
}

export function ToggleRow({
  title,
  description,
  checked,
  onCheckedChange,
  extra,
}: {
  title: string;
  description?: string;
  checked: boolean;
  onCheckedChange: (v: boolean) => void;
  extra?: ReactNode;
}) {
  return (
    <div className="flex w-full items-center gap-[16px] px-[16px] py-[14px]">
      <div className="flex min-w-0 flex-1 flex-col gap-[2px]">
        <p className={T.label}>{title}</p>
        {description ? <p className={T.small}>{description}</p> : null}
      </div>
      {extra}
      <Switch
        checked={checked}
        onCheckedChange={onCheckedChange}
        aria-label={title}
      />
    </div>
  );
}

/* ── Checkbox & radio ────────────────────────────────────── */

export function CheckboxBox({ checked }: { checked: boolean }) {
  return checked ? (
    <span className="relative block size-[18px] shrink-0 overflow-hidden rounded-[5px] bg-[var(--color-brand-primary)]">
      <img
        src={checkTick}
        alt=""
        aria-hidden="true"
        className="absolute left-0 top-0 size-[18px]"
      />
    </span>
  ) : (
    <span className="block size-[18px] shrink-0 rounded-[5px] border-[1.5px] border-[var(--color-border-subtle)] bg-[var(--color-panel-bg)]" />
  );
}

export function RadioDot({ checked }: { checked: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "block size-[18px] shrink-0 rounded-full bg-[var(--color-panel-bg)]",
        checked
          ? "border-[5px] border-[var(--color-brand-primary)]"
          : "border-[1.5px] border-[var(--color-border-subtle)]",
      )}
    />
  );
}

/* ── Status pill ─────────────────────────────────────────── */

export type StatusTone = "green" | "muted" | "amber" | "blue" | "pink";

const TONES: Record<StatusTone, { bg: string; fg: string }> = {
  green: { bg: "#ddf3e4", fg: "#1b6b3a" },
  muted: { bg: "#efefed", fg: "#86847f" },
  amber: { bg: "#fcebcf", fg: "#8a5a06" },
  blue: { bg: "#dce6fb", fg: "#1e3a8a" },
  pink: { bg: "#fbe1ec", fg: "#c21f1f" },
};

export function StatusPill({
  tone,
  children,
  dot = true,
}: {
  tone: StatusTone;
  children: ReactNode;
  dot?: boolean;
}) {
  const t = TONES[tone];
  return (
    <span
      className="inline-flex shrink-0 items-center gap-[6px] whitespace-nowrap rounded-full px-[8px] py-[3px] text-[13px] leading-[18px] tracking-[-0.026px]"
      style={{ backgroundColor: t.bg, color: t.fg }}
    >
      {dot ? (
        <span
          className="size-[6px] rounded-full"
          style={{ backgroundColor: t.fg }}
        />
      ) : null}
      {children}
    </span>
  );
}

/* ── Drawer (right side panel, 480 wide) ─────────────────── */

export function Drawer({
  open,
  title,
  onClose,
  children,
  footer,
}: {
  open: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;
  return createPortal(
    <div className="fixed inset-0 z-50">
      <button
        type="button"
        aria-label="Close panel"
        onClick={onClose}
        className="absolute inset-0 cursor-default bg-[var(--color-overlay)]"
      />
      <aside
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="absolute right-0 top-0 flex h-full w-full max-w-[480px] flex-col bg-[var(--color-panel-bg)] shadow-[-8px_0px_16px_0px_#0000002e]"
      >
        <header className="flex items-center border-b border-[var(--color-border-subtle)] px-[24px] py-[18px]">
          <h2 className={cn(T.title, "flex-1")}>{title}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="size-[24px] shrink-0 rounded-[6px] hover:bg-[var(--color-page-bg)]"
          >
            <img src={closeIcon} alt="" className="size-[24px]" />
          </button>
        </header>
        <div className="flex min-h-0 flex-1 flex-col gap-[20px] overflow-y-auto px-[24px] pb-[24px] pt-[22px]">
          {children}
        </div>
        {footer ? (
          <footer className="flex justify-end gap-[10px] border-t border-[var(--color-border-subtle)] px-[24px] py-[16px]">
            {footer}
          </footer>
        ) : null}
      </aside>
    </div>,
    document.body,
  );
}

/* ── Centered dialog (rounded 16, pt26 px28 pb24) ────────── */

export function Dialog({
  open,
  title,
  onClose,
  children,
  footer,
  width = 520,
}: {
  open: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
  width?: number;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  if (!open) return null;
  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center p-[16px]">
      <button
        type="button"
        aria-label="Close dialog"
        onClick={onClose}
        className="absolute inset-0 cursor-default bg-[var(--color-overlay)]"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        style={{ maxWidth: width }}
        className="relative flex max-h-full w-full flex-col gap-[18px] overflow-y-auto rounded-[16px] bg-[var(--color-panel-bg)] px-[28px] pb-[24px] pt-[26px] shadow-[0px_16px_24px_0px_#0000002e]"
      >
        <div className="flex w-full items-start gap-[12px]">
          <h2 className="flex-1 text-[20px] font-medium leading-[24px] tracking-[-0.12px] text-[var(--color-text-primary)]">
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="size-[22px] shrink-0 rounded-[6px] hover:bg-[var(--color-page-bg)]"
          >
            <img src={close22} alt="" className="size-[22px]" />
          </button>
        </div>
        {children}
        {footer ? (
          <div className="flex w-full justify-end gap-[10px] pt-[4px]">
            {footer}
          </div>
        ) : null}
      </div>
    </div>,
    document.body,
  );
}

/* ── Row actions menu ────────────────────────────────────── */

export function RowMenu({
  open,
  onOpenChange,
  label,
  items,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  label: string;
  items: { label: string; onSelect: () => void; danger?: boolean }[];
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) =>
      !ref.current?.contains(e.target as Node) && onOpenChange(false);
    const onKey = (e: KeyboardEvent) =>
      e.key === "Escape" && onOpenChange(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open, onOpenChange]);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => onOpenChange(!open)}
        className="flex h-[24px] w-[20px] items-center justify-center rounded-[6px] text-[16px] font-medium leading-[24px] text-[var(--color-text-muted)] hover:bg-[var(--color-kbd-bg)]"
      >
        ⋮
      </button>
      {open ? (
        <div
          role="menu"
          className="absolute right-0 top-[calc(100%+4px)] z-20 flex w-[160px] flex-col rounded-[12px] border border-[var(--color-border-subtle)] bg-[var(--color-panel-bg)] p-[6px] shadow-[0px_8px_24px_0px_#0000001f]"
        >
          {items.map((it) => (
            <button
              key={it.label}
              type="button"
              role="menuitem"
              onClick={() => {
                onOpenChange(false);
                it.onSelect();
              }}
              className={cn(
                "rounded-[8px] px-[10px] py-[8px] text-left text-[14px] leading-[20px] tracking-[-0.056px] hover:bg-[var(--color-page-bg)]",
                it.danger
                  ? "text-[var(--color-text-danger)]"
                  : "text-[var(--color-text-primary)]",
              )}
            >
              {it.label}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}

/* ── Full-screen page header (close · breadcrumb · primary) ── */

export function FullScreenHeader({
  crumb,
  onClose,
  closeLabel,
  children,
}: {
  crumb: string;
  onClose: () => void;
  closeLabel: string;
  children?: ReactNode;
}) {
  return (
    <header className="sticky top-0 z-10 flex items-center gap-[12px] border-b border-[var(--color-border-subtle)] bg-[var(--color-panel-bg)] px-[24px] py-[14px]">
      <button
        type="button"
        onClick={onClose}
        aria-label={closeLabel}
        className="flex size-[36px] shrink-0 items-center justify-center rounded-full bg-[var(--color-kbd-bg)] hover:bg-[var(--color-nav-item-active)]"
      >
        <img src={close20} alt="" className="size-[20px]" />
      </button>
      <p className={cn(T.bodyMuted, "min-w-0 flex-1 truncate")}>{crumb}</p>
      {children}
    </header>
  );
}
