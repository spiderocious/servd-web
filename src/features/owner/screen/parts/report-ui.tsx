import { useEffect, useRef } from "react";
import { Show } from "meemaw";
import type { ReactNode } from "react";
import { cn } from "@shared/utils/cn";
import {
  chevronDownUrl,
  closeUrl,
  downloadUrl,
  helpUrl,
  rowChevronUrl,
} from "@ui/assets/reports";
import { MaskIcon, ReportChips } from "../../layout/owner-nav";

/* Shared building blocks for Finance + Reports (Figma 205:50736, 206:52284 …). */

export function ReportPage({
  children,
  withChips = false,
}: Readonly<{ children: ReactNode; withChips?: boolean }>) {
  return (
    <div className="mx-auto flex w-full max-w-[1200px] flex-col gap-[20px] px-[16px] pb-[32px] pt-[20px] md:gap-[24px] md:px-[32px] md:pt-[24px] lg:gap-[28px] lg:px-[48px] lg:pb-[24px] lg:pt-[48px] xl:px-[96px]">
      <Show when={withChips}>
        <ReportChips />
      </Show>
      {children}
    </div>
  );
}

export function DatePill({
  label,
  chevron = true,
  className,
}: Readonly<{ label: string; chevron?: boolean; className?: string }>) {
  return (
    <button
      type="button"
      className={cn(
        "flex items-center justify-center gap-[8px] rounded-full border border-[var(--color-border-subtle)] bg-[var(--color-panel-bg)] px-[14px] py-[9px] text-[14px] font-medium leading-[20px] tracking-[-0.056px] whitespace-nowrap text-[var(--color-text-primary)] transition-colors hover:bg-[var(--color-action-ghost-hover)]",
        className,
      )}
    >
      {label}
      <Show when={chevron}>
        <img src={chevronDownUrl} alt="" aria-hidden="true" width={16} height={16} className="block size-[16px]" />
      </Show>
    </button>
  );
}

export function PrimaryPill({
  children,
  onClick,
  className,
}: Readonly<{ children: ReactNode; onClick?: () => void; className?: string }>) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "flex items-center justify-center rounded-full bg-[var(--color-brand-primary)] px-[16px] py-[10px] text-[14px] font-medium leading-[20px] tracking-[-0.056px] whitespace-nowrap text-white transition-colors hover:bg-[var(--color-brand-primary-hover)]",
        className,
      )}
    >
      {children}
    </button>
  );
}

export function PageHeader({
  title,
  description,
  dateLabel = "Last 7 days · 28 Nov – 4 Dec",
  onExport,
}: Readonly<{ title: string; description: string; dateLabel?: string; onExport?: () => void }>) {
  return (
    <header className="flex flex-col gap-[12px] lg:gap-[16px]">
      <div className="flex flex-col gap-[16px] md:flex-row md:items-center md:justify-between md:gap-[24px]">
        <h1 className="text-[28px] font-medium leading-[34px] tracking-[-0.7px] text-[var(--color-text-primary)] md:text-[40px] md:leading-[48px] md:tracking-[-1px] lg:text-[44px] lg:leading-[52px] lg:tracking-[-1.1px]">
          {title}
        </h1>
        <div className="flex flex-col gap-[8px] md:flex-row md:items-center md:gap-[10px]">
          <DatePill label={dateLabel} className="w-full md:w-auto" />
          <PrimaryPill onClick={onExport} className="w-full md:w-auto">
            Export report
          </PrimaryPill>
        </div>
      </div>
      <p className="text-[15px] leading-[20px] tracking-[-0.06px] text-[var(--color-text-muted)]">
        {description}
      </p>
    </header>
  );
}

export function HelpIcon() {
  return <img src={helpUrl} alt="" aria-hidden="true" width={14} height={14} className="block size-[14px] shrink-0" />;
}

export function DeltaChip({ value, negative }: Readonly<{ value: string; negative?: boolean }>) {
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center rounded-[99px] px-[6px] py-[2px] text-[13px] leading-[18px] whitespace-nowrap",
        negative
          ? "bg-[var(--color-kbd-bg)] text-[var(--color-text-danger)]"
          : "bg-[var(--color-paid-bg)] text-[var(--color-paid-fg)]",
      )}
    >
      {negative ? "↓" : "↑"} {value}
    </span>
  );
}

export interface Stat {
  title: string;
  value: string;
  delta?: string;
  deltaNegative?: boolean;
  deltaLabel?: string;
  sub?: string;
  help?: boolean;
}

export function StatCard({ stat, className }: Readonly<{ stat: Stat; className?: string }>) {
  return (
    <div
      className={cn(
        "flex min-w-0 flex-col gap-[6px] rounded-[12px] border border-[var(--color-border-subtle)] bg-[var(--color-panel-bg)] p-[16px]",
        className,
      )}
    >
      <p className="flex items-center gap-[6px] text-[15px] leading-[20px] tracking-[-0.06px] text-[var(--color-text-muted)]">
        <span className="truncate">{stat.title}</span>
        <Show when={stat.help !== false}>
          <HelpIcon />
        </Show>
      </p>
      <p className="text-[22px] font-medium leading-[38px] tracking-[-0.44px] text-[var(--color-text-primary)]">
        {stat.value}
      </p>
      <Show when={!!stat.delta}>
        <p className="flex flex-wrap items-center gap-x-[6px] gap-y-[2px]">
          <DeltaChip value={stat.delta ?? ""} negative={stat.deltaNegative} />
          <span className="text-[13px] leading-[18px] text-[var(--color-text-muted)]">
            {stat.deltaLabel ?? "vs prev. period"}
          </span>
        </p>
      </Show>
      <Show when={!!stat.sub}>
        <p className="text-[13px] leading-[18px] text-[var(--color-text-muted)]">{stat.sub}</p>
      </Show>
    </div>
  );
}

export function StatGrid({ stats }: Readonly<{ stats: Stat[] }>) {
  return (
    <div className="grid grid-cols-1 items-start gap-[12px] sm:grid-cols-2 lg:grid-cols-4">
      {stats.map((s) => (
        <StatCard key={s.title} stat={s} />
      ))}
    </div>
  );
}

export function SectionHeading({
  title,
  sub,
  action,
  inBar = false,
}: Readonly<{ title: string; sub?: string; action?: ReactNode; inBar?: boolean }>) {
  return (
    <div className={cn("flex items-end justify-between gap-[16px]", !inBar && "pt-[8px]")}>
      <div className="flex min-w-0 flex-col gap-[4px]">
        <h2 className="text-[26px] font-medium leading-[32px] tracking-[-0.65px] text-[var(--color-text-primary)] md:text-[34px] md:leading-[42px] md:tracking-[-0.85px]">
          {title}
        </h2>
        <Show when={!!sub}>
          <p className="text-[13px] leading-[18px] text-[var(--color-text-muted)]">{sub}</p>
        </Show>
      </div>
      {action}
    </div>
  );
}

/** Report section: heading left, tools right on desktop; tools stack full-width below lg. */
export function SectionBar({
  title,
  sub,
  children,
}: Readonly<{ title: string; sub?: string; children: ReactNode }>) {
  return (
    <div className="flex flex-col gap-[16px] pt-[8px] lg:flex-row lg:items-center lg:justify-between lg:gap-[24px]">
      <SectionHeading title={title} sub={sub} inBar />
      <div className="flex flex-col gap-[12px] lg:flex-row lg:items-center lg:gap-[10px] [&>*]:max-lg:w-full">
        {children}
      </div>
    </div>
  );
}

export interface SegmentItem<T extends string> {
  id: T;
  label: string;
  count?: string;
}

export function SegmentedTabs<T extends string>({
  items,
  value,
  onChange,
  className,
}: Readonly<{ items: SegmentItem<T>[]; value: T; onChange: (v: T) => void; className?: string }>) {
  return (
    <div
      role="tablist"
      className={cn("flex shrink-0 items-center gap-[4px] overflow-x-auto rounded-[9px] bg-[var(--color-kbd-bg)] p-[3px]", className)}
    >
      {items.map((it) => {
        const active = it.id === value;
        return (
          <button
            key={it.id}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(it.id)}
            className={cn(
              "flex shrink-0 items-center gap-[6px] rounded-[7px] px-[12px] py-[6px] text-[14px] leading-[20px] tracking-[-0.056px] whitespace-nowrap transition-colors",
              active
                ? "bg-[var(--color-panel-bg)] font-medium text-[var(--color-text-primary)] shadow-[0_1px_1px_0_#0000000f]"
                : "text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)]",
            )}
          >
            {it.label}
            <Show when={!!it.count}>
              <span className="text-[13px] leading-[18px] text-[var(--color-text-muted)]">{it.count}</span>
            </Show>
          </button>
        );
      })}
    </div>
  );
}

export function SearchField({
  placeholder,
  value,
  onChange,
  className,
}: Readonly<{ placeholder: string; value: string; onChange: (v: string) => void; className?: string }>) {
  return (
    <input
      type="search"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      aria-label={placeholder}
      className={cn(
        "min-w-0 rounded-[8px] border border-[var(--color-border-subtle)] bg-[var(--color-panel-bg)] px-[12px] py-[9px] text-[14px] leading-[20px] tracking-[-0.056px] text-[var(--color-text-primary)] outline-none placeholder:text-[var(--color-text-muted)] focus:border-[var(--color-border-focus)]",
        className,
      )}
    />
  );
}

export function GhostPill({
  children,
  onClick,
  variant = "filled",
  icon,
  className,
}: Readonly<{
  children: ReactNode;
  onClick?: () => void;
  variant?: "filled" | "outline";
  icon?: string;
  className?: string;
}>) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "flex shrink-0 items-center justify-center gap-[6px] rounded-full text-[14px] font-medium leading-[20px] tracking-[-0.056px] whitespace-nowrap text-[var(--color-text-primary)] transition-colors",
        variant === "filled"
          ? "bg-[var(--color-kbd-bg)] px-[12px] py-[8px] hover:bg-[var(--color-border-subtle)]"
          : "border border-[var(--color-border-subtle)] bg-[var(--color-panel-bg)] px-[14px] py-[9px] hover:bg-[var(--color-action-ghost-hover)]",
        className,
      )}
    >
      <Show when={!!icon}>
        <MaskIcon src={icon ?? ""} size={16} className="text-[var(--color-text-primary)]" />
      </Show>
      {children}
    </button>
  );
}

export const downloadIconUrl = downloadUrl;

/** Tools row: tabs, search, actions. Stacks full-width below lg (Figma tablet/mobile). */
export function ToolsRow({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <div className="flex flex-col gap-[12px] lg:flex-row lg:items-end lg:gap-[24px] [&>*]:max-lg:w-full">
      {children}
    </div>
  );
}

/* ── Status pills ── */

export type PillTone = "paid" | "refunded" | "neutral" | "progress" | "done" | "passed";

const PILL_TONES: Record<PillTone, { box: string; dot: string }> = {
  paid: { box: "bg-[var(--color-paid-bg)] text-[var(--color-paid-fg)]", dot: "bg-[var(--color-paid-fg)]" },
  refunded: { box: "bg-[var(--color-kbd-bg)] text-[var(--color-text-danger)]", dot: "bg-[var(--color-text-danger)]" },
  neutral: { box: "bg-[var(--color-kbd-bg)] text-[var(--color-text-primary)]", dot: "bg-[var(--color-text-primary)]" },
  progress: { box: "bg-[var(--color-badge-bg)] text-[var(--color-brand-primary)]", dot: "bg-[var(--color-brand-primary)]" },
  done: { box: "bg-[var(--color-positive-bg)] text-[var(--color-done-fg)]", dot: "bg-[var(--color-done-fg)]" },
  passed: { box: "bg-[var(--color-warning-bg)] text-[var(--color-passed-fg)]", dot: "bg-[var(--color-passed-fg)]" },
};

export function StatusPill({
  tone,
  label,
  dot = true,
  size = 13,
}: Readonly<{ tone: PillTone; label: string; dot?: boolean; size?: 12 | 13 }>) {
  const t = PILL_TONES[tone];
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center gap-[6px] rounded-[99px] px-[8px] py-[3px] whitespace-nowrap",
        size === 13 ? "text-[13px] leading-[18px]" : "text-[12px] font-medium leading-[16px]",
        t.box,
      )}
    >
      <Show when={dot && !!t.dot}>
        <span aria-hidden="true" className={cn("size-[6px] shrink-0 rounded-full", t.dot)} />
      </Show>
      {label}
    </span>
  );
}

export function Dot({ color, size = 8 }: Readonly<{ color: string; size?: 6 | 8 }>) {
  return (
    <span
      aria-hidden="true"
      className="shrink-0 rounded-full"
      style={{ width: size, height: size, background: color }}
    />
  );
}

/* ── Tables ── */

export interface Column<R> {
  key: string;
  header: string;
  /** Tailwind width class, e.g. "w-[140px]" or "flex-1". */
  width: string;
  align?: "left" | "right";
  /** Hide the column on tablet (md–lg). */
  hideOnTablet?: boolean;
  cellClass?: string | ((row: R) => string);
  render: (row: R) => ReactNode;
}

export function DataTable<R>({
  columns,
  rows,
  rowKey,
  onRowClick,
  selectedKey,
  rowPadding = "py-[13px]",
  mobileRow,
  label,
}: Readonly<{
  columns: Column<R>[];
  rows: R[];
  rowKey: (r: R) => string;
  onRowClick?: (r: R) => void;
  selectedKey?: string | null;
  rowPadding?: string;
  mobileRow: (r: R) => ListRowProps;
  label: string;
}>) {
  const visibility = (c: Column<R>) => (c.hideOnTablet ? "hidden lg:flex" : "flex");
  return (
    <>
      {/* md+ : table */}
      <div role="table" aria-label={label} className="hidden w-full flex-col md:flex">
        <div role="row" className="flex items-center gap-0 border-b border-[var(--color-border-subtle)]">
          {columns.map((c) => (
            <div
              key={c.key}
              role="columnheader"
              className={cn(
                visibility(c),
                "min-w-0 shrink-0 py-[14px] text-[14px] leading-[20px] tracking-[-0.056px] text-[var(--color-text-muted)]",
                c.width,
                c.align === "right" ? "justify-end text-right" : "",
              )}
            >
              {c.header}
            </div>
          ))}
        </div>
        {rows.map((r) => {
          const k = rowKey(r);
          const selected = selectedKey === k;
          return (
            <div
              key={k}
              role="row"
              tabIndex={onRowClick ? 0 : undefined}
              aria-selected={onRowClick ? selected : undefined}
              onClick={onRowClick ? () => onRowClick(r) : undefined}
              onKeyDown={
                onRowClick
                  ? (e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        onRowClick(r);
                      }
                    }
                  : undefined
              }
              className={cn(
                "flex items-center border-b border-[var(--color-border-subtle)] transition-colors",
                onRowClick &&
                  "cursor-pointer hover:bg-[var(--color-page-bg)] focus-visible:bg-[var(--color-page-bg)] focus-visible:outline-none",
                selected && "bg-[var(--color-page-bg)]",
              )}
            >
              {columns.map((c) => (
                <div
                  key={c.key}
                  role="cell"
                  className={cn(
                    visibility(c),
                    "min-w-0 shrink-0 items-center text-[14px] leading-[20px] tracking-[-0.056px] text-[var(--color-text-primary)]",
                    rowPadding,
                    c.width,
                    c.align === "right" ? "justify-end text-right" : "",
                    typeof c.cellClass === "function" ? c.cellClass(r) : c.cellClass,
                  )}
                >
                  {c.render(r)}
                </div>
              ))}
            </div>
          );
        })}
      </div>

      {/* mobile : list rows */}
      <ul aria-label={label} className="flex flex-col overflow-hidden rounded-[12px] border border-[var(--color-border-subtle)] md:hidden">
        {rows.map((r) => (
          <li key={rowKey(r)} className="border-b border-[var(--color-border-subtle)] last:border-b-0">
            <ListRow {...mobileRow(r)} onClick={onRowClick ? () => onRowClick(r) : undefined} />
          </li>
        ))}
      </ul>
    </>
  );
}

export interface ListRowProps {
  title: ReactNode;
  meta: ReactNode;
  value?: ReactNode;
  status?: ReactNode;
  onClick?: () => void;
}

/** Servd / List row (mobile). */
export function ListRow({ title, meta, value, status, onClick }: Readonly<ListRowProps>) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex w-full items-center gap-[12px] py-[12px] pl-[16px] pr-[12px] text-left transition-colors active:bg-[var(--color-page-bg)]"
    >
      <span className="flex min-w-0 flex-1 flex-col gap-[2px]">
        <span className="truncate text-[15px] font-medium leading-[20px] tracking-[-0.06px] text-[var(--color-text-primary)]">
          {title}
        </span>
        <span className="truncate text-[13px] leading-[18px] text-[var(--color-text-muted)]">{meta}</span>
      </span>
      <span className="flex shrink-0 flex-col items-end gap-[4px]">
        <Show when={value !== undefined}>
          <span className="text-[14px] font-medium leading-[20px] text-[var(--color-text-primary)]">{value}</span>
        </Show>
        {status}
      </span>
      <img src={rowChevronUrl} alt="" aria-hidden="true" width={18} height={18} className="block size-[18px] shrink-0" />
    </button>
  );
}

export function Pagination({
  summary,
  pages,
  showPrevious = true,
}: Readonly<{ summary: string; pages?: (number | "…")[]; showPrevious?: boolean }>) {
  const btn =
    "rounded-[6px] px-[10px] py-[5px] text-[13px] leading-[18px] text-[var(--color-text-muted)] transition-colors hover:bg-[var(--color-kbd-bg)] hover:text-[var(--color-text-primary)]";
  return (
    <div className="flex items-center justify-between gap-[12px] pt-[16px]">
      <p className="text-[13px] leading-[18px] text-[var(--color-text-muted)]">{summary}</p>
      <div className="flex items-center gap-[4px]">
        <Show when={showPrevious}>
          <button type="button" className={cn(btn, "hidden sm:block")}>
            ‹ Previous
          </button>
        </Show>
        {(pages ?? []).map((p, i) =>
          p === "…" ? (
            <span key={`e${i}`} className="hidden px-[6px] text-[13px] text-[var(--color-text-muted)] sm:block">
              …
            </span>
          ) : (
            <button
              key={p}
              type="button"
              aria-current={i === 0 ? "page" : undefined}
              className={cn(
                btn,
                "hidden sm:block",
                i === 0 && "bg-[var(--color-badge-bg)] text-[var(--color-brand-primary)] hover:bg-[var(--color-badge-bg)] hover:text-[var(--color-brand-primary)]",
              )}
            >
              {p}
            </button>
          ),
        )}
        <button type="button" className={btn}>
          Next ›
        </button>
      </div>
    </div>
  );
}

/* ── Right-side drawer (Figma 205:51957) ── */

export function Drawer({
  open,
  onClose,
  title,
  headerExtra,
  children,
  footer,
}: Readonly<{
  open: boolean;
  onClose: () => void;
  title: string;
  headerExtra?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
}>) {
  const panelRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const prev = document.activeElement as HTMLElement | null;
    panelRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      prev?.focus?.();
    };
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[160]" role="dialog" aria-modal="true" aria-label={title}>
      <button
        type="button"
        aria-label="Close"
        tabIndex={-1}
        onClick={onClose}
        className="absolute inset-0 bg-[#0f0f1266] animate-[menu-fade-in_160ms_ease-out]"
      />
      <div
        ref={panelRef}
        tabIndex={-1}
        className="absolute inset-y-0 right-0 flex w-full max-w-[480px] flex-col bg-[var(--color-panel-bg)] shadow-[var(--shadow-drawer)] outline-none animate-[drawer-in_var(--motion-drawer)_var(--easing-out)] motion-reduce:animate-none"
      >
        <div className="flex shrink-0 items-center gap-[10px] border-b border-[var(--color-border-subtle)] px-[20px] py-[18px] md:px-[24px]">
          <h2 className="truncate text-[16px] font-medium leading-[24px] tracking-[-0.16px] text-[var(--color-text-primary)]">
            {title}
          </h2>
          {headerExtra}
          <span className="flex-1" />
          <button
            type="button"
            aria-label="Close"
            onClick={onClose}
            className="flex size-[32px] shrink-0 items-center justify-center rounded-[8px] transition-colors hover:bg-[var(--color-page-bg)]"
          >
            <MaskIcon src={closeUrl} size={24} className="text-[var(--color-text-primary)]" />
          </button>
        </div>
        <div className="flex min-h-0 flex-1 flex-col gap-[22px] overflow-y-auto px-[20px] pb-[24px] pt-[20px] md:px-[24px]">
          {children}
        </div>
        <Show when={!!footer}>
          <div className="flex shrink-0 items-center justify-between gap-[12px] border-t border-[var(--color-border-subtle)] px-[20px] py-[16px] pb-[max(16px,env(safe-area-inset-bottom))] md:px-[24px]">
            {footer}
          </div>
        </Show>
      </div>
    </div>
  );
}

export function DetailLines({ lines }: Readonly<{ lines: [string, ReactNode][] }>) {
  return (
    <dl className="flex flex-col rounded-[12px] bg-[var(--color-page-bg)] p-[14px]">
      {lines.map(([k, v]) => (
        <div key={k} className="flex items-start justify-between gap-[16px] py-[6px] text-[14px] leading-[20px] tracking-[-0.056px]">
          <dt className="shrink-0 text-[var(--color-text-muted)]">{k}</dt>
          <dd className="text-right text-[var(--color-text-primary)]">{v}</dd>
        </div>
      ))}
    </dl>
  );
}

export function ActivityList({
  events,
}: Readonly<{ events: { label: string; time: string; color: string }[] }>) {
  return (
    <div className="flex flex-col gap-[10px]">
      <h3 className="text-[14px] font-medium leading-[20px] tracking-[-0.056px] text-[var(--color-text-primary)]">
        Activity
      </h3>
      <ol className="flex flex-col gap-[10px]">
        {events.map((e) => (
          <li key={e.label} className="flex items-center gap-[10px]">
            <Dot color={e.color} />
            <span className="flex-1 text-[14px] leading-[20px] tracking-[-0.056px] text-[var(--color-text-primary)]">
              {e.label}
            </span>
            <span className="shrink-0 text-[13px] leading-[18px] text-[var(--color-text-muted)]">{e.time}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}
