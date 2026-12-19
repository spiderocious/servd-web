import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { ROUTES } from "@shared/constants/routes";
import { cn } from "@shared/utils/cn";
import { apiClient } from "@shared/services/api-client";
import { EP } from "@shared/constants/endpoints";
import { useToast } from "@shared/context/toast-context";
import { ApiError } from "@shared/types/api-error";
import { resolveError } from "@shared/api/codes";
import type { AiSnapJobView, AiSnapSelection } from "../types/aisnap";
import closeIcon from "@ui/assets/menu-manual/close.svg";
import doneIcon from "@ui/assets/menu-review/done.svg";
import summaryBowl from "@ui/assets/menu-review/summary-bowl.svg";
import summaryTimer from "@ui/assets/menu-review/summary-timer.svg";
import flowPhoto from "@ui/assets/menu-review/flow-photo.svg";
import flowArrow from "@ui/assets/menu-review/flow-arrow.svg";
import flowBowl from "@ui/assets/menu-review/flow-bowl.svg";
import chevronDown from "@ui/assets/menu-review/chevron-down.svg";
import chevronRight from "@ui/assets/menu-review/chevron-right.svg";

/* ── Local editable mirror of the real extracted tree ───────────────── */

interface Dish {
  categoryIndex: number;
  dishIndex: number;
  name: string;
  priceMinor: number;
  confidence: number;
  flags: string[];
  included: boolean;
}

interface Category {
  name: string;
  open: boolean;
  dishes: Dish[];
}

function fromJob(job: AiSnapJobView): Category[] {
  return job.extracted.map((cat) => ({
    name: cat.name,
    open: true,
    dishes: cat.dishes.map((d, dishIndex) => ({
      categoryIndex: 0, // patched below once we know the category index
      dishIndex,
      name: d.name,
      priceMinor: Number(d.price.amount),
      confidence: d.confidence,
      flags: d.flags,
      included: true,
    })),
  })).map((cat, categoryIndex) => ({
    ...cat,
    dishes: cat.dishes.map((d) => ({ ...d, categoryIndex })),
  }));
}

const naira = (minor: number) => `₦${Math.round(minor / 100).toLocaleString("en-NG")}`;

/* ── Shared styles ────────────────────────────────────────────────── */

const COLS = {
  dish: "w-[320px]",
  flags: "w-[260px]",
  price: "w-[140px]",
  status: "w-[100px]",
};
const CHIP =
  "rounded-[6px] bg-[#fcebcf] px-[8px] py-[3px] text-[13px] leading-[18px] tracking-[-0.026px] text-[#8a5a06] whitespace-nowrap";
const BODY = "text-[14px] leading-[20px] tracking-[-0.056px]";
const SMALL = "text-[13px] leading-[18px] tracking-[-0.026px]";
const AMBER_FG = "text-[#8a5a06]";
const EMPTY = <p className={cn(BODY, "text-[var(--color-text-muted)]")}>—</p>;

const FLAG_LABEL: Record<string, string> = {
  low_confidence: "Double-check this one",
  no_price: "No price found",
};

/* ── Pieces ───────────────────────────────────────────────────────── */

function InlineEdit({
  value,
  onSave,
  className,
  inputClassName,
  label,
}: Readonly<{
  value: string;
  onSave: (v: string) => void;
  className?: string;
  inputClassName?: string;
  label: string;
}>) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(value);

  if (!editing) {
    return (
      <button
        type="button"
        onClick={() => {
          setDraft(value);
          setEditing(true);
        }}
        className={cn(
          "rounded-[4px] text-left hover:bg-[rgba(31,28,26,0.04)]",
          className,
        )}
      >
        {value}
      </button>
    );
  }

  const commit = () => {
    setEditing(false);
    if (draft.trim() && draft !== value) onSave(draft.trim());
  };

  return (
    <input
      autoFocus
      aria-label={label}
      value={draft}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={commit}
      onKeyDown={(e) => {
        if (e.key === "Enter") commit();
        if (e.key === "Escape") setEditing(false);
      }}
      className={cn(
        "rounded-[6px] border-[1.5px] border-[var(--color-brand-primary)] bg-[var(--color-panel-bg)] px-[8px] py-[2px] outline-none",
        inputClassName,
      )}
    />
  );
}

function PriceCell({
  dish,
  onSave,
}: Readonly<{ dish: Dish; onSave: (priceMinor: number) => void }>) {
  const parse = (v: string) => Math.round(Number(v.replace(/[^\d.]/g, "")) * 100);
  const flagged = dish.flags.includes("no_price");

  if (flagged) {
    return (
      <label className="flex items-center rounded-[6px] border-[1.5px] border-[#8a5a06] bg-[var(--color-panel-bg)] px-[10px] py-[6px] focus-within:border-[var(--color-brand-primary)]">
        <span className={cn(BODY, "text-[var(--color-text-primary)]")}>₦</span>
        <input
          defaultValue={dish.priceMinor ? (dish.priceMinor / 100).toLocaleString("en-NG") : ""}
          placeholder="0"
          inputMode="decimal"
          aria-label={`Price for ${dish.name}`}
          onBlur={(e) => e.target.value && onSave(parse(e.target.value))}
          onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
          className={cn(
            BODY,
            "w-[70px] bg-transparent text-[var(--color-text-primary)] outline-none",
          )}
        />
      </label>
    );
  }

  return (
    <InlineEdit
      label={`Price for ${dish.name}`}
      value={naira(dish.priceMinor)}
      onSave={(v) => parse(v) > 0 && onSave(parse(v))}
      className={cn(BODY, "text-[var(--color-text-primary)]")}
      inputClassName={cn(BODY, "w-[96px]")}
    />
  );
}

function DishRow({
  dish,
  onChange,
}: Readonly<{
  dish: Dish;
  onChange: (patch: Partial<Dish>) => void;
}>) {
  const flagged = dish.flags.length > 0;
  return (
    <div
      className={cn(
        "flex w-full items-center border-t border-[var(--color-border-subtle)] px-[20px] py-[14px]",
        flagged && dish.included && "bg-[#fff7e5]",
        !dish.included && "opacity-50",
      )}
    >
      <div className="flex w-[36px] shrink-0 items-center pr-[8px]">
        <input
          type="checkbox"
          checked={dish.included}
          onChange={(e) => onChange({ included: e.target.checked })}
          aria-label={`Include ${dish.name}`}
          className="size-[16px] accent-[var(--color-brand-primary)]"
        />
      </div>

      <div className={cn(COLS.dish, "flex shrink-0 items-center pr-[12px]")}>
        <InlineEdit
          label="Dish name"
          value={dish.name}
          onSave={(name) => onChange({ name })}
          className="max-w-full truncate text-[15px] leading-[20px] tracking-[-0.06px] text-[var(--color-text-primary)]"
          inputClassName="w-[220px] text-[15px] leading-[20px]"
        />
      </div>

      <div className={cn(COLS.flags, "flex shrink-0 flex-wrap gap-[6px] pr-[12px]")}>
        {dish.flags.length
          ? dish.flags.map((f) => (
              <span key={f} className={CHIP}>
                {FLAG_LABEL[f] ?? f}
              </span>
            ))
          : EMPTY}
      </div>

      <div className={cn(COLS.price, "flex shrink-0 items-start")}>
        <PriceCell dish={dish} onSave={(priceMinor) => onChange({ priceMinor })} />
      </div>

      <div className={cn(COLS.status, "flex shrink-0 items-start")}>
        {flagged ? (
          <span className={cn(SMALL, AMBER_FG, "whitespace-nowrap")}>Needs a check</span>
        ) : (
          <img src={doneIcon} alt="Looks good" width={20} height={20} className="block size-[20px]" />
        )}
      </div>
    </div>
  );
}

function CategoryHeader({
  category,
  onToggle,
  onRename,
}: Readonly<{
  category: Category;
  onToggle: () => void;
  onRename: (name: string) => void;
}>) {
  const count = category.dishes.filter((d) => d.included).length;
  const allGood = category.dishes.every((d) => d.flags.length === 0);
  const collapsedSummary = !category.open && allGood;

  return (
    <div
      className={cn(
        "flex w-full items-center gap-[10px] border-t border-[var(--color-border-subtle)] px-[20px]",
        collapsedSummary ? "py-[12px]" : "py-[10px]",
      )}
    >
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={category.open}
        aria-label={`${category.open ? "Collapse" : "Expand"} ${category.name}`}
        className="flex size-[16px] shrink-0 items-center justify-center"
      >
        <img
          src={category.open ? chevronDown : chevronRight}
          alt=""
          width={16}
          height={16}
          className="block size-[16px]"
        />
      </button>
      <InlineEdit
        label="Category name"
        value={category.name}
        onSave={onRename}
        className={cn(BODY, "font-semibold text-[var(--color-text-primary)] whitespace-nowrap")}
        inputClassName={cn(BODY, "w-[200px] font-semibold")}
      />
      <button
        type="button"
        onClick={onToggle}
        className={cn(SMALL, "flex-1 text-left text-[var(--color-text-muted)]")}
      >
        {count} {count === 1 ? "dish" : "dishes"}
        {collapsedSummary && " · all look good"}
      </button>
      {collapsedSummary && (
        <img src={doneIcon} alt="All look good" width={20} height={20} className="block size-[20px]" />
      )}
    </div>
  );
}

/* ── Screen ───────────────────────────────────────────────────────── */

/**
 * @figma-screen Owner · Menu · AI Snap · Review
 * @figma-node   2216:16951
 * @figma-url    https://www.figma.com/design/dsroCp3uKgv0ksHAbiB2en/Servd?node-id=2216-16951
 * @figma-verified 2026-12-18
 * @route /owner/menu/ai-snap/review
 * @figma-note Review/edit extracted dishes before publishing. Frames: review 2216:16951 (older
 *   193:30494), publish-with-checks-left 2301:18979, published 2301:19258. Rebuilt off real
 *   JobView.extracted (NOTE-38) — no fake photo upload, only real low_confidence/no_price flags.
 */
export function OwnerMenuAiSnapReviewScreen() {
  const navigate = useNavigate();
  const location = useLocation();
  const { toast } = useToast();
  // groupId was already sent when the job was created (screen 1) — publish reads it off the job,
  // not the nav state, so it isn't needed here.
  const state = location.state as { menuName?: string; jobId?: string } | null;
  const menuName = state?.menuName ?? "Lunch menu";
  const jobId = state?.jobId;

  const [job, setJob] = useState<AiSnapJobView | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [publishing, setPublishing] = useState(false);
  const loadedJobId = useRef<string | null>(null);

  useEffect(() => {
    if (!jobId) {
      navigate(ROUTES.OWNER.MENU_AI_SNAP.absPath, { replace: true });
      return;
    }
    if (loadedJobId.current === jobId) return;
    let cancelled = false;
    setLoading(true);
    apiClient
      .get<AiSnapJobView>(EP.OWNER_AISNAP_JOB(jobId))
      .then((j) => {
        if (cancelled) return;
        loadedJobId.current = jobId;
        setJob(j);
        setCategories(fromJob(j));
      })
      .catch((err) => {
        if (cancelled) return;
        toast(err instanceof ApiError ? resolveError(err).message : "Couldn't load this job.", "error");
        navigate(ROUTES.OWNER.MENU_AI_SNAP.absPath, { replace: true });
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [jobId, navigate, toast]);

  const updateDish = (ci: number, di: number, patch: Partial<Dish>) =>
    setCategories((prev) =>
      prev.map((c, i) =>
        i === ci
          ? { ...c, dishes: c.dishes.map((d) => (d.dishIndex === di ? { ...d, ...patch } : d)) }
          : c,
      ),
    );

  const dishes = categories.flatMap((c) => c.dishes);
  const included = dishes.filter((d) => d.included);
  const flagged = included.filter((d) => d.flags.length > 0).length;

  const publishLabel = `Publish ${included.length} ${included.length === 1 ? "dish" : "dishes"} to ${menuName}`;

  const publish = async () => {
    if (!job || included.length === 0 || publishing) return;
    setPublishing(true);
    try {
      const selections: AiSnapSelection[] = included.map((d) => ({
        categoryIndex: d.categoryIndex,
        dishIndex: d.dishIndex,
        name: d.name,
        priceMinor: d.priceMinor,
      }));
      await apiClient.post(EP.OWNER_AISNAP_JOB_PUBLISH(job.id), { selections });
      toast(`Published ${included.length} ${included.length === 1 ? "dish" : "dishes"}.`, "success");
      navigate(ROUTES.OWNER.MENU.absPath);
    } catch (err) {
      toast(err instanceof ApiError ? resolveError(err).message : "Couldn't publish those dishes.", "error");
    } finally {
      setPublishing(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[var(--color-panel-bg)]">
        <p className={cn(BODY, "text-[var(--color-text-muted)]")}>Loading your menu…</p>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col items-center bg-[var(--color-panel-bg)]">
      <header className="sticky top-0 z-30 flex w-full items-center gap-[12px] border-b border-[var(--color-border-subtle)] bg-[var(--color-panel-bg)] px-[24px] py-[14px]">
        <button
          type="button"
          aria-label="Close"
          onClick={() => navigate(ROUTES.OWNER.MENU_ADD.absPath)}
          className="size-[32px] shrink-0 rounded-[8px] hover:bg-[var(--color-page-bg)]"
        >
          <img src={closeIcon} alt="" width={32} height={32} className="block size-[32px]" />
        </button>
        <p className={cn(BODY, "min-w-0 flex-1 truncate text-[var(--color-text-muted)]")}>
          {menuName} · AI Snap
        </p>
        <button
          type="button"
          onClick={() => navigate(ROUTES.OWNER.MENU.absPath)}
          className={cn(
            BODY,
            "shrink-0 rounded-[999px] border border-[var(--color-border-subtle)] px-[14px] py-[8px] font-medium text-[var(--color-text-primary)] hover:bg-[var(--color-page-bg)]",
          )}
        >
          Discard
        </button>
        <button
          type="button"
          onClick={publish}
          disabled={included.length === 0 || publishing}
          className={cn(
            BODY,
            "shrink-0 rounded-[999px] bg-[var(--color-brand-primary)] px-[14px] py-[8px] font-medium text-white hover:opacity-90 disabled:opacity-40 disabled:pointer-events-none",
          )}
        >
          {publishing ? "Publishing…" : publishLabel}
        </button>
      </header>

      <main className="flex w-full max-w-[1248px] flex-col items-center gap-[32px] px-[24px] pb-[80px] pt-[40px]">
        <div className="flex flex-col items-center gap-[12px]">
          <div className="flex items-center gap-[8px]" aria-hidden="true">
            <img src={flowPhoto} alt="" width={20} height={20} className="block size-[20px]" />
            <img src={flowArrow} alt="" width={16} height={16} className="block size-[16px]" />
            <img src={flowBowl} alt="" width={20} height={20} className="block size-[20px]" />
          </div>
          <h1 className="text-[34px] font-medium leading-[42px] tracking-[-0.85px] text-[var(--color-text-primary)]">
            Review your menu
          </h1>
          <div className="flex flex-wrap items-center justify-center gap-[24px] text-[15px] leading-[20px] tracking-[-0.06px]">
            <span className="flex items-center gap-[8px] text-[var(--color-text-primary)]">
              <img src={doneIcon} alt="" width={20} height={20} className="block size-[20px]" />
              {dishes.length} {dishes.length === 1 ? "dish" : "dishes"} found
            </span>
            <span className="flex items-center gap-[8px] text-[var(--color-text-primary)]">
              <img src={summaryBowl} alt="" width={18} height={18} className="block size-[18px]" />
              {categories.length} {categories.length === 1 ? "category" : "categories"}
            </span>
            {flagged > 0 && (
              <span className={cn("flex items-center gap-[8px]", AMBER_FG)}>
                <img src={summaryTimer} alt="" width={18} height={18} className="block size-[18px]" />
                {flagged} need{flagged === 1 ? "s" : ""} a quick check
              </span>
            )}
          </div>
        </div>

        <div className="flex min-w-0 w-full flex-1 flex-col overflow-x-auto rounded-[12px] border border-[var(--color-border-subtle)]">
          <div
            className={cn(
              BODY,
              "flex w-full bg-[var(--color-page-bg)] px-[20px] py-[12px] text-[var(--color-text-muted)]",
            )}
          >
            <p className="w-[36px] shrink-0" />
            <p className={cn(COLS.dish, "shrink-0")}>Dish</p>
            <p className={cn(COLS.flags, "shrink-0")}>Flags</p>
            <p className={cn(COLS.price, "shrink-0")}>Price</p>
            <p className={cn(COLS.status, "shrink-0")}>Status</p>
          </div>
          {categories.map((c, ci) => (
            <div key={`${c.name}-${ci}`} className="contents">
              <CategoryHeader
                category={c}
                onToggle={() =>
                  setCategories((prev) =>
                    prev.map((x, i) => (i === ci ? { ...x, open: !x.open } : x)),
                  )
                }
                onRename={(name) =>
                  setCategories((prev) => prev.map((x, i) => (i === ci ? { ...x, name } : x)))
                }
              />
              {c.open &&
                c.dishes.map((d) => (
                  <DishRow
                    key={`${ci}-${d.dishIndex}`}
                    dish={d}
                    onChange={(patch) => updateDish(ci, d.dishIndex, patch)}
                  />
                ))}
            </div>
          ))}
        </div>

        <p className={cn(SMALL, "text-center text-[var(--color-text-muted)]")}>
          Click any cell to edit. Uncheck a dish to leave it out of the menu. Dishes with a flag need
          a quick check before publishing.
        </p>
      </main>
    </div>
  );
}
