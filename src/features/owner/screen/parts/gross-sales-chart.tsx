import { useState } from "react";
import { cn } from "@shared/utils/cn";
import { chevronDownUrl, legendLineUrl } from "@ui/assets/reports";

/* "Gross sales by month" — Figma 206:52284. Plot: 270px tall, grid y=10…240, 230px = ₦20m / 6k items. */

export interface MonthPoint {
  short: string;
  name: string;
  gross: number; // in ₦ millions
  items: number;
  partial?: boolean;
}

const TOP = 10;
const BASE = 240;
const SPAN = BASE - TOP; // 230
const GROSS_MAX = 20;
const ITEMS_MAX = 6000;
const GRID = [0, 1, 2, 3, 4].map((i) => TOP + (SPAN / 4) * i);
const LEFT_LABELS = ["₦20m", "₦15m", "₦10m", "₦5m", "0"];
const RIGHT_LABELS = ["6k", "4.5k", "3k", "1.5k", "0"];

const naira = (m: number) => `₦${Math.round(m * 1_000_000).toLocaleString("en-NG")}`;

export function GrossSalesChart({ months }: Readonly<{ months: MonthPoint[] }>) {
  const fallback = months.length - 2; // latest full month
  const [hover, setHover] = useState<number | null>(null);
  const active = hover ?? fallback;
  const n = months.length;

  const barH = (m: MonthPoint) => (m.gross / GROSS_MAX) * SPAN;
  const pointY = (m: MonthPoint) => BASE - (m.items / ITEMS_MAX) * SPAN;
  const xPct = (i: number) => ((i + 0.5) / n) * 100;
  const a = months[active];
  const tipY = Math.min(BASE - barH(a), pointY(a)) - 10;
  // Not enough room above the bar/point: sit beside the point instead (as in Figma's November tooltip).
  const beside = tipY < 56;
  const sideRight = xPct(active) < 50;

  return (
    <section className="flex flex-col gap-[16px] rounded-[12px] border border-[var(--color-border-subtle)] bg-[var(--color-panel-bg)] p-[16px] md:p-[20px]">
      <div className="flex flex-col gap-[12px] md:flex-row md:items-start md:justify-between">
        <div className="flex flex-col gap-[2px]">
          <h2 className="text-[16px] font-medium leading-[24px] tracking-[-0.16px] text-[var(--color-text-primary)]">
            Gross sales by month
          </h2>
          <p className="text-[13px] leading-[18px] text-[var(--color-text-muted)]">
            ₦151,700,000 so far in 2026 · December to date
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-[16px]">
          <span className="flex items-center gap-[6px] text-[13px] leading-[18px] text-[var(--color-text-muted)]">
            <span aria-hidden="true" className="size-[10px] rounded-[3px] bg-[var(--color-chart-bar)]" />
            Gross sales (₦)
          </span>
          <span className="flex items-center gap-[6px] text-[13px] leading-[18px] text-[var(--color-text-muted)]">
            <img src={legendLineUrl} alt="" aria-hidden="true" width={16} height={16} className="block size-[16px] [[data-theme=dark]_&]:invert" />
            Items sold
          </span>
          <button
            type="button"
            className="flex items-center gap-[6px] rounded-full border border-[var(--color-border-subtle)] px-[14px] py-[7px] text-[14px] font-medium leading-[20px] text-[var(--color-text-primary)] hover:bg-[var(--color-action-ghost-hover)]"
          >
            2026
            <img src={chevronDownUrl} alt="" aria-hidden="true" width={16} height={16} className="block size-[16px]" />
          </button>
        </div>
      </div>

      <div className="-mx-[16px] overflow-x-auto px-[16px] md:mx-0 md:px-0">
        <div className="relative h-[270px] min-w-[640px]" onMouseLeave={() => setHover(null)}>
          {/* grid + axis labels */}
          {GRID.map((y, i) => (
            <div key={y} className="pointer-events-none absolute inset-x-0" style={{ top: y }}>
              <span className="absolute left-0 -translate-y-1/2 text-[12px] leading-[16px] text-[var(--color-text-muted)]">
                {LEFT_LABELS[i]}
              </span>
              <span className="absolute left-[52px] right-[40px] border-t border-[var(--color-border-subtle)]" />
              <span className="absolute right-0 -translate-y-1/2 text-[12px] leading-[16px] text-[var(--color-text-muted)]">
                {RIGHT_LABELS[i]}
              </span>
            </div>
          ))}

          {/* plot */}
          <div className="absolute bottom-0 left-[52px] right-[40px] top-0">
            {/* bars + hover targets + month labels */}
            <div className="absolute inset-0 flex">
              {months.map((m, i) => (
                <button
                  key={m.short}
                  type="button"
                  aria-label={`${m.name}: ${naira(m.gross)} gross sales, ${m.items.toLocaleString("en-NG")} items`}
                  onMouseEnter={() => setHover(i)}
                  onFocus={() => setHover(i)}
                  onBlur={() => setHover(null)}
                  className="group relative flex-1 focus-visible:outline-none"
                >
                  <span
                    className={cn(
                      "absolute left-1/2 w-[40px] max-w-[70%] -translate-x-1/2 rounded-t-[4px] bg-[var(--color-chart-bar)] transition-[filter]",
                      m.partial && "opacity-45",
                      active === i && hover !== null && "brightness-95",
                      "group-focus-visible:ring-2 group-focus-visible:ring-[var(--color-border-focus)]",
                    )}
                    style={{ top: BASE - barH(m), height: barH(m) }}
                  />
                  <span className="absolute left-1/2 top-[248px] -translate-x-1/2 text-[12px] leading-[16px] text-[var(--color-text-muted)]">
                    {m.short}
                  </span>
                </button>
              ))}
            </div>

            {/* items line */}
            <svg className="pointer-events-none absolute inset-0 h-full w-full overflow-visible" viewBox={`0 0 100 270`} preserveAspectRatio="none" aria-hidden="true">
              <polyline
                fill="none"
                stroke="var(--color-text-primary)"
                strokeWidth={1.33}
                vectorEffect="non-scaling-stroke"
                strokeLinejoin="round"
                points={months.map((m, i) => `${xPct(i)},${pointY(m)}`).join(" ")}
              />
            </svg>
            {months.map((m, i) => (
              <span
                key={m.short}
                aria-hidden="true"
                className="pointer-events-none absolute size-[7px] -translate-x-1/2 -translate-y-1/2 rounded-full border-[1.33px] border-[var(--color-text-primary)] bg-[var(--color-panel-bg)]"
                style={{ left: `${xPct(i)}%`, top: pointY(m) }}
              />
            ))}

            {/* tooltip */}
            <div
              key={active}
              role="status"
              className={cn(
                "pointer-events-none absolute z-10 flex flex-col whitespace-nowrap rounded-[8px] bg-[var(--color-tooltip-bg)] px-[10px] py-[8px] text-white animate-[tooltip-in_140ms_ease-out] motion-reduce:animate-none",
                beside
                  ? sideRight
                    ? "translate-x-[12px]"
                    : "-translate-x-[calc(100%+12px)]"
                  : "-translate-x-1/2 -translate-y-full",
              )}
              style={
                beside
                  ? { left: `${xPct(active)}%`, top: Math.max(0, pointY(a) - 30) }
                  : { left: `clamp(110px, ${xPct(active)}%, calc(100% - 110px))`, top: tipY }
              }
            >
              <span className="text-[13px] leading-[18px] text-white/70">{a.name}</span>
              <span className="text-[15px] leading-[20px] tracking-[-0.06px]">
                {naira(a.gross)} · {a.items.toLocaleString("en-NG")} items
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
