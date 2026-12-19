import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { ReactNode, RefObject } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { OwnerShell } from "../layout/owner-shell";
import { ROUTES } from "@shared/constants/routes";
import { useToast } from "@shared/context/toast-context";
import { cn } from "@shared/utils/cn";
import { apiClient } from "@shared/services/api-client";
import { EP } from "@shared/constants/endpoints";
import { ApiError } from "@shared/types/api-error";
import { resolveError } from "@shared/api/codes";
import { formatMoney } from "@shared/utils/money";
import type {
  MenuCategory,
  MenuGroup,
  MenuItemView,
} from "../types/menu";
import { itemToInput } from "../types/menu";
import metaClockIcon from "@ui/assets/menu-group/meta-clock.svg";
import eyeIcon from "@ui/assets/menu-group/eye.svg";
import settingsIcon from "@ui/assets/menu-group/settings.svg";
import addDishesIcon from "@ui/assets/menu-group/add-dishes.svg";
import chevronDownWhite from "@ui/assets/menu-group/chevron-down-white.svg";
import bowlIcon from "@ui/assets/menu-group/bowl.svg";
import editIcon from "@ui/assets/menu-group/menu-edit.svg";
import duplicateIcon from "@ui/assets/menu-group/menu-duplicate.svg";
import soldOutIcon from "@ui/assets/menu-group/menu-sold-out.svg";
import hideIcon from "@ui/assets/menu-group/menu-hide.svg";
import moveIcon from "@ui/assets/menu-group/menu-move.svg";
import deleteIcon from "@ui/assets/menu-group/menu-delete.svg";
import dropdownTypeIcon from "@ui/assets/menu-group/dropdown-type.svg";
import dropdownSnapIcon from "@ui/assets/menu-group/dropdown-snap.svg";

/* ------------------------------------------------------------------ */
/* Data                                                                */
/* ------------------------------------------------------------------ */

type Tab = "all" | "categories" | "addons";
type DishStatus = "available" | "sold_out" | "hidden";

/** Display row for the "All items" table — derived from a real MenuItemView plus its category's
 * name (the API gives items a bare categoryId, never an embedded name). */
interface Dish {
  id: string;
  name: string;
  sub?: string;
  categoryId: string;
  category: string;
  variations: string;
  price: string;
  prep: string;
  status: DishStatus;
  img?: string;
  raw: MenuItemView;
}

/** Display row for the "Categories" table. The API has GET/POST but still no PATCH/DELETE for
 * categories (FLAG-15's GET is now wired; renaming/hiding/reordering a category still has no
 * endpoint), so `dishes`/`available` are derived by counting items that reference this categoryId,
 * and edit/delete/reorder stay disabled in the UI — see flagged.md. */
interface Category {
  id: string;
  name: string;
  dishes: number;
  available: number;
  visible: boolean;
  img?: string;
}

/** Display row for the "Add-ons" table. There is no backend for variation sets or side sets at all
 * (no create/list route exists anywhere — confirmed by reading menu.routes.go in full), so this
 * tab has nothing real to show or create; it renders a blocked/disabled state. See flagged.md. */
interface AddOn {
  id: string;
  name: string;
  price: string;
  usedOn: string[];
  available: boolean;
}

function dishStatusFromItem(status: MenuItemView["status"]): DishStatus {
  return status;
}

function priceLabelFor(item: MenuItemView): string {
  if (item.basePrice) return formatMoney(item.basePrice);
  if (item.variationSetId) return "Has variations";
  return "—";
}

function toDish(item: MenuItemView, categoryName: string): Dish {
  return {
    id: item.id,
    name: item.name,
    sub: item.tag ?? undefined,
    categoryId: item.categoryId,
    category: categoryName,
    variations: item.variationSetId ? "Has variations" : "—",
    price: priceLabelFor(item),
    prep: item.prepMinutes ? `${item.prepMinutes} mins` : "—",
    status: dishStatusFromItem(item.status),
    img: item.photoUrl ?? undefined,
    raw: item,
  };
}

function toCategories(items: MenuItemView[], known: MenuCategory[]): Category[] {
  const byId = new Map(known.map((c) => [c.id, c]));
  for (const item of items) {
    if (!byId.has(item.categoryId)) {
      // Shouldn't happen now that `known` comes from a real GET, but an item could in principle
      // reference a category that's since been deleted elsewhere — fall back rather than crash.
      byId.set(item.categoryId, { id: item.categoryId, name: "Uncategorized", visible: true, sortOrder: 0 });
    }
  }
  return Array.from(byId.values()).map((c) => {
    const inCat = items.filter((i) => i.categoryId === c.id);
    const available = inCat.filter((i) => i.status === "available").length;
    return { id: c.id, name: c.name, dishes: inCat.length, available, visible: c.visible };
  });
}

const ROWS_OPTIONS = [10, 20, 50];

function ordinal(n: number) {
  const s = ["th", "st", "nd", "rd"];
  const v = n % 100;
  return n + (s[(v - 20) % 10] || s[v] || s[0]);
}

/* ------------------------------------------------------------------ */
/* Small building blocks                                               */
/* ------------------------------------------------------------------ */

function Icon({ src, size = 16 }: { src: string; size?: number }) {
  return (
    <img
      src={src}
      alt=""
      aria-hidden="true"
      width={size}
      height={size}
      className="block shrink-0"
      style={{ width: size, height: size }}
    />
  );
}

function Thumb({ img }: { img?: string }) {
  if (img) {
    return (
      <img
        src={img}
        alt=""
        className="size-[40px] shrink-0 rounded-[8px] object-cover"
      />
    );
  }
  return (
    <div className="relative size-[40px] shrink-0 overflow-hidden rounded-[8px] bg-[#efefed]">
      <span className="absolute left-[11px] top-[11px]">
        <Icon src={bowlIcon} size={18} />
      </span>
    </div>
  );
}

function StatusPill({
  tone,
  children,
}: {
  tone: "green" | "pink" | "grey";
  children: ReactNode;
}) {
  return (
    <span
      className={cn(
        "inline-flex shrink-0 rounded-[99px] px-[10px] py-[3px] text-[11px] font-semibold leading-[14px] tracking-[-0.044px] whitespace-nowrap",
        tone === "green" && "bg-[#ddf3e4] text-[#1b6b3a]",
        tone === "pink" && "bg-[#fbe1ec] text-[var(--color-text-danger)]",
        tone === "grey" && "bg-[#efefed] text-[var(--color-text-muted)]",
      )}
    >
      {children}
    </span>
  );
}

function DishStatusPill({ status }: { status: DishStatus }) {
  if (status === "sold_out")
    return <StatusPill tone="pink">Sold out</StatusPill>;
  if (status === "hidden") return <StatusPill tone="grey">Hidden</StatusPill>;
  return <StatusPill tone="green">Available</StatusPill>;
}

function RowCheckbox({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
}) {
  return (
    <input
      type="checkbox"
      aria-label={label}
      checked={checked}
      onChange={(e) => onChange(e.target.checked)}
      className={cn(
        "relative block size-[16px] shrink-0 cursor-pointer appearance-none rounded-[4px] border-[1.5px] border-[var(--color-border-subtle)] bg-[var(--color-panel-bg)] transition-colors",
        "checked:border-[var(--color-brand-primary)] checked:bg-[var(--color-brand-primary)]",
        "checked:after:absolute checked:after:left-[4px] checked:after:top-[1px] checked:after:h-[8px] checked:after:w-[4.5px] checked:after:rotate-45 checked:after:border-b-[1.5px] checked:after:border-r-[1.5px] checked:after:border-white checked:after:content-['']",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-border-focus)] focus-visible:ring-offset-1",
      )}
    />
  );
}

function ToolPill({
  children,
  onClick,
  active,
}: {
  children: ReactNode;
  onClick?: () => void;
  active?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        "shrink-0 rounded-[999px] px-[12px] py-[8px] text-[14px] font-medium leading-[20px] tracking-[-0.056px] whitespace-nowrap text-[var(--color-text-primary)] transition-colors",
        active ? "bg-[#e4e4e1]" : "bg-[#efefed] hover:bg-[#e4e4e1]",
      )}
    >
      {children}
    </button>
  );
}

function NewPill({
  children,
  onClick,
}: {
  children: ReactNode;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="shrink-0 rounded-[999px] border border-[var(--color-brand-primary)] px-[12px] py-[8px] text-[14px] font-medium leading-[20px] tracking-[-0.056px] whitespace-pre text-[var(--color-brand-primary)] transition-colors hover:bg-[#dce6fb]"
    >
      {children}
    </button>
  );
}

/* ------------------------------------------------------------------ */
/* Popover (fixed-position, flips above when there's no room below)    */
/* ------------------------------------------------------------------ */

function usePopover() {
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      const t = e.target as Node;
      if (panelRef.current?.contains(t) || triggerRef.current?.contains(t))
        return;
      setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    const close = () => setOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    window.addEventListener("resize", close);
    document.addEventListener("scroll", close, true);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("resize", close);
      document.removeEventListener("scroll", close, true);
    };
  }, [open]);

  return { open, setOpen, triggerRef, panelRef };
}

function FloatingPanel({
  anchor,
  panelRef,
  width,
  gap = 4,
  children,
  className,
}: {
  anchor: RefObject<HTMLElement | null>;
  panelRef: RefObject<HTMLDivElement | null>;
  width: number;
  gap?: number;
  children: ReactNode;
  className?: string;
}) {
  const [pos, setPos] = useState<{ top: number; left: number } | null>(null);

  useLayoutEffect(() => {
    const a = anchor.current;
    const p = panelRef.current;
    if (!a || !p) return;
    const r = a.getBoundingClientRect();
    const h = p.offsetHeight;
    const below = r.bottom + gap;
    const top =
      below + h > window.innerHeight - 8 ? Math.max(8, r.top - gap - h) : below;
    const left = Math.max(8, r.right - width);
    setPos({ top, left });
  }, [anchor, panelRef, width, gap, children]);

  return (
    <div
      ref={panelRef}
      role="menu"
      style={{ top: pos?.top ?? -9999, left: pos?.left ?? -9999, width }}
      className={cn(
        "fixed z-50 flex flex-col gap-[2px] overflow-clip rounded-[12px] border border-[var(--color-border-subtle)] bg-[var(--color-panel-bg)] p-[6px]",
        className,
      )}
    >
      {children}
    </div>
  );
}

interface MenuAction {
  label: string;
  icon: string;
  onSelect: () => void;
  danger?: boolean;
  divider?: boolean;
}

function MenuItem({
  icon,
  label,
  danger,
  onSelect,
}: Omit<MenuAction, "divider">) {
  return (
    <button
      type="button"
      role="menuitem"
      onClick={onSelect}
      className={cn(
        "flex h-[36px] w-full shrink-0 items-center gap-[10px] rounded-[8px] px-[10px] py-[8px] text-left text-[14px] font-medium leading-[20px] outline-none transition-colors",
        "hover:bg-[#ececea] focus-visible:bg-[#ececea]",
        danger
          ? "text-[var(--color-text-danger)]"
          : "text-[var(--color-text-primary)]",
      )}
    >
      <Icon src={icon} />
      <span className="min-w-0 flex-1 truncate">{label}</span>
    </button>
  );
}

function Divider() {
  return (
    <div className="w-full shrink-0 py-[4px]" role="separator">
      <div className="h-px w-full bg-[var(--color-border-subtle)]" />
    </div>
  );
}

const ROW_MENU_SHADOW =
  "shadow-[0px_1px_3px_0px_#0000000f,0px_8px_24px_0px_#0000001f]";

/** The ⋮ trigger and its row menu. `submenu` lets an action swap the list in place. */
function RowMenu({
  label,
  actions,
  submenu,
}: {
  label: string;
  actions: MenuAction[];
  submenu?: {
    trigger: string;
    title: string;
    options: { label: string; current?: boolean; onSelect: () => void }[];
  };
}) {
  const { open, setOpen, triggerRef, panelRef } = usePopover();
  const [view, setView] = useState<"main" | "sub">("main");

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        aria-label={`Actions for ${label}`}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={(e) => {
          e.stopPropagation();
          setView("main");
          setOpen((v) => !v);
        }}
        className={cn(
          "flex h-[24px] w-[16px] items-center justify-center rounded-[4px] text-[16px] font-medium leading-[24px] tracking-[-0.096px] text-[var(--color-text-muted)] transition-colors hover:text-[var(--color-text-primary)]",
          open && "text-[var(--color-text-primary)]",
        )}
      >
        ⋮
      </button>
      {open && (
        <FloatingPanel
          anchor={triggerRef}
          panelRef={panelRef}
          width={232}
          className={ROW_MENU_SHADOW}
        >
          {view === "main" &&
            actions.map((a) => (
              <div key={a.label} className="contents">
                {a.divider && <Divider />}
                <MenuItem
                  icon={a.icon}
                  label={a.label}
                  danger={a.danger}
                  onSelect={() => {
                    if (submenu && a.label === submenu.trigger) {
                      setView("sub");
                      return;
                    }
                    a.onSelect();
                    setOpen(false);
                  }}
                />
              </div>
            ))}
          {view === "sub" && submenu && (
            <>
              <button
                type="button"
                onClick={() => setView("main")}
                className="flex h-[32px] w-full items-center gap-[6px] rounded-[8px] px-[10px] text-left text-[13px] font-medium leading-[18px] text-[var(--color-text-muted)] hover:bg-[#ececea]"
              >
                ‹ {submenu.title}
              </button>
              <Divider />
              {submenu.options.map((o) => (
                <button
                  key={o.label}
                  type="button"
                  role="menuitemradio"
                  aria-checked={o.current}
                  disabled={o.current}
                  onClick={() => {
                    o.onSelect();
                    setOpen(false);
                  }}
                  className={cn(
                    "flex h-[36px] w-full shrink-0 items-center justify-between rounded-[8px] px-[10px] text-left text-[14px] font-medium leading-[20px] text-[var(--color-text-primary)] transition-colors hover:bg-[#ececea]",
                    o.current &&
                      "cursor-default text-[var(--color-text-muted)] hover:bg-transparent",
                  )}
                >
                  {o.label}
                  {o.current && (
                    <span className="text-[12px] font-normal">Current</span>
                  )}
                </button>
              ))}
            </>
          )}
        </FloatingPanel>
      )}
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Header + Add dishes dropdown                                        */
/* ------------------------------------------------------------------ */

function AddDishesButton({
  onTypeIn,
  onSnap,
}: {
  onTypeIn: () => void;
  onSnap: () => void;
}) {
  const { open, setOpen, triggerRef, panelRef } = usePopover();
  const options = [
    {
      title: "Type them in",
      sub: "Add dishes one by one",
      icon: dropdownTypeIcon,
      onSelect: onTypeIn,
    },
    {
      title: "AI Snap a menu photo",
      sub: "We pull out dishes, prices and add-ons",
      icon: dropdownSnapIcon,
      onSelect: onSnap,
    },
  ];
  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="flex shrink-0 items-center gap-[8px] overflow-clip rounded-[999px] bg-[var(--color-brand-primary)] px-[16px] py-[10px] text-[14px] font-medium leading-[20px] whitespace-nowrap text-white transition-opacity hover:opacity-90"
      >
        <Icon src={addDishesIcon} />
        Add dishes
        <span className={cn("transition-transform", open && "rotate-180")}>
          <Icon src={chevronDownWhite} />
        </span>
      </button>
      {open && (
        <FloatingPanel
          anchor={triggerRef}
          panelRef={panelRef}
          width={300}
          gap={8}
          className="shadow-[0px_8px_24px_0px_#0000001f]"
        >
          {options.map((o) => (
            <button
              key={o.title}
              type="button"
              role="menuitem"
              onClick={() => {
                setOpen(false);
                o.onSelect();
              }}
              className="flex w-full shrink-0 items-center gap-[12px] overflow-clip rounded-[8px] p-[10px] text-left outline-none transition-colors hover:bg-[#ececea] focus-visible:bg-[#ececea]"
            >
              <span className="flex size-[36px] shrink-0 items-center justify-center rounded-[10px] bg-[#dce6fb]">
                <Icon src={o.icon} size={18} />
              </span>
              <span className="flex min-w-0 flex-1 flex-col gap-[2px] whitespace-nowrap">
                <span className="text-[14px] font-medium leading-[20px] text-[var(--color-text-primary)]">
                  {o.title}
                </span>
                <span className="text-[12px] leading-[16px] text-[var(--color-text-muted)]">
                  {o.sub}
                </span>
              </span>
            </button>
          ))}
        </FloatingPanel>
      )}
    </>
  );
}

function OutlinePill({
  icon,
  children,
  onClick,
}: {
  icon: string;
  children: ReactNode;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex shrink-0 items-center gap-[8px] overflow-clip rounded-[999px] border border-[var(--color-border-subtle)] bg-[var(--color-panel-bg)] px-[16px] py-[10px] text-[14px] font-medium leading-[20px] whitespace-nowrap text-[var(--color-text-primary)] transition-colors hover:bg-[var(--color-page-bg)]"
    >
      <Icon src={icon} />
      {children}
    </button>
  );
}

function MetaPill({ icon, children }: { icon: string; children: ReactNode }) {
  return (
    <span className="flex shrink-0 items-center gap-[6px] overflow-clip rounded-[999px] bg-[#efefed] px-[10px] py-[5px] text-[13px] font-medium leading-[18px] whitespace-nowrap text-[var(--color-text-primary)]">
      <Icon src={icon} size={14} />
      {children}
    </span>
  );
}

/* ------------------------------------------------------------------ */
/* Tables                                                              */
/* ------------------------------------------------------------------ */

const HEADER_ROW =
  "flex w-full items-center border-b border-[var(--color-border-subtle)] py-[14px]";
const BODY_ROW =
  "flex w-full items-center border-b border-[var(--color-border-subtle)] py-[12px]";
const HEAD_TEXT =
  "text-[14px] leading-[20px] tracking-[-0.056px] whitespace-nowrap text-[var(--color-text-muted)]";
const CELL_TEXT =
  "text-[14px] leading-[20px] tracking-[-0.056px] whitespace-nowrap text-[var(--color-text-primary)]";
const NAME_TEXT =
  "text-[15px] leading-[20px] tracking-[-0.06px] text-[var(--color-text-primary)]";
const SUB_TEXT =
  "text-[13px] leading-[18px] tracking-[-0.026px] text-[var(--color-text-muted)]";

function Pagination({
  page,
  pages,
  onPage,
  total,
  noun,
  rows,
  onRows,
}: {
  page: number;
  pages: number;
  onPage: (p: number) => void;
  total: number;
  noun: [string, string];
  rows: number;
  onRows: (r: number) => void;
}) {
  const { open, setOpen, triggerRef, panelRef } = usePopover();
  const nav = (
    label: string,
    glyph: string,
    target: number,
    disabled: boolean,
  ) => (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={() => onPage(target)}
      className="text-[var(--color-text-muted)] transition-colors hover:text-[var(--color-text-primary)] disabled:cursor-default disabled:hover:text-[var(--color-text-muted)]"
    >
      {glyph}
    </button>
  );
  return (
    <div className="flex w-full items-center pt-[8px] text-[14px] leading-[20px] tracking-[-0.056px] whitespace-nowrap text-[var(--color-text-muted)]">
      <div className="flex min-w-0 flex-1 items-start gap-[16px]">
        {nav("First page", "«", 1, page <= 1)}
        {nav("Previous page", "‹", page - 1, page <= 1)}
        <span>
          {page} / {pages}
        </span>
        {nav("Next page", "›", page + 1, page >= pages)}
        {nav("Last page", "»", pages, page >= pages)}
      </div>
      <p className="shrink-0">
        {total} {total === 1 ? noun[0] : noun[1]}
      </p>
      <div className="flex min-w-0 flex-1 justify-end">
        <button
          ref={triggerRef}
          type="button"
          aria-haspopup="menu"
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
          className="transition-colors hover:text-[var(--color-text-primary)]"
        >
          {rows} rows ˄
        </button>
        {open && (
          <FloatingPanel
            anchor={triggerRef}
            panelRef={panelRef}
            width={120}
            className={ROW_MENU_SHADOW}
          >
            {ROWS_OPTIONS.map((r) => (
              <button
                key={r}
                type="button"
                role="menuitemradio"
                aria-checked={r === rows}
                onClick={() => {
                  onRows(r);
                  setOpen(false);
                }}
                className={cn(
                  "flex h-[36px] w-full items-center rounded-[8px] px-[10px] text-left text-[14px] font-medium leading-[20px] text-[var(--color-text-primary)] hover:bg-[#ececea]",
                  r === rows && "bg-[#ececea]",
                )}
              >
                {r} rows
              </button>
            ))}
          </FloatingPanel>
        )}
      </div>
    </div>
  );
}

function usePaged<T>(list: T[]) {
  const [rows, setRows] = useState(10);
  const [page, setPage] = useState(1);
  const pages = Math.max(1, Math.ceil(list.length / rows));
  const safePage = Math.min(page, pages);
  const slice = list.slice((safePage - 1) * rows, safePage * rows);
  return {
    slice,
    page: safePage,
    pages,
    rows,
    setPage,
    setRows: (r: number) => {
      setRows(r);
      setPage(1);
    },
  };
}

function useSelection() {
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const toggle = (id: string, on: boolean) =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (on) next.add(id);
      else next.delete(id);
      return next;
    });
  return { selected, toggle };
}

/* ---------------------------- All items --------------------------- */

function AllItemsTable({
  dishes,
  categories,
  onEdit,
  onToggleStatus,
  onDelete,
  onDuplicate,
  onMoveCategory,
}: {
  dishes: Dish[];
  categories: Category[];
  onEdit: (d: Dish) => void;
  onToggleStatus: (d: Dish, status: DishStatus) => void;
  onDelete: (d: Dish) => void;
  onDuplicate: (d: Dish) => void;
  onMoveCategory: (d: Dish, categoryId: string) => void;
}) {
  const { selected, toggle } = useSelection();
  const paged = usePaged(dishes);

  return (
    <div className="flex w-full flex-col">
      <div className={HEADER_ROW}>
        <div className="h-[20px] w-[36px] shrink-0" />
        <p className={cn(HEAD_TEXT, "min-w-0 flex-1")}>Item</p>
        <p className={cn(HEAD_TEXT, "w-[132px] shrink-0")}>Category</p>
        <p className={cn(HEAD_TEXT, "w-[132px] shrink-0")}>Variations</p>
        <p className={cn(HEAD_TEXT, "w-[132px] shrink-0")}>Price</p>
        <p className={cn(HEAD_TEXT, "w-[108px] shrink-0")}>Prep time</p>
        <p className={cn(HEAD_TEXT, "w-[128px] shrink-0")}>Status</p>
        <div className="h-[20px] w-[32px] shrink-0" />
      </div>

      {paged.slice.map((d) => {
        const dim = d.status === "sold_out" && "opacity-50";
        return (
          <div key={d.id} className={BODY_ROW}>
            <div className="flex w-[36px] shrink-0 items-center">
              <RowCheckbox
                label={`Select ${d.name}`}
                checked={selected.has(d.id)}
                onChange={(v) => toggle(d.id, v)}
              />
            </div>
            <div
              className={cn("flex min-w-0 flex-1 items-center gap-[8px]", dim)}
            >
              <Thumb img={d.img} />
              <div className="flex min-w-0 flex-col items-start gap-[2px] whitespace-nowrap">
                <button
                  type="button"
                  onClick={() => onEdit(d)}
                  className={cn(
                    NAME_TEXT,
                    "max-w-full truncate text-left hover:underline",
                  )}
                >
                  {d.name}
                </button>
                {d.sub && <p className={SUB_TEXT}>{d.sub}</p>}
              </div>
            </div>
            <p className={cn(CELL_TEXT, "w-[132px] shrink-0 truncate", dim)}>
              {d.category}
            </p>
            <p className={cn(CELL_TEXT, "w-[132px] shrink-0 truncate", dim)}>
              {d.variations}
            </p>
            <p className={cn(CELL_TEXT, "w-[132px] shrink-0 truncate", dim)}>
              {d.price}
            </p>
            <p className={cn(CELL_TEXT, "w-[108px] shrink-0", dim)}>{d.prep}</p>
            <div className="flex w-[128px] shrink-0 items-center">
              <DishStatusPill status={d.status} />
            </div>
            <div className="flex w-[32px] shrink-0 items-center justify-end">
              <RowMenu
                label={d.name}
                actions={[
                  {
                    label: "Edit dish",
                    icon: editIcon,
                    onSelect: () => onEdit(d),
                  },
                  {
                    label: "Duplicate",
                    icon: duplicateIcon,
                    onSelect: () => onDuplicate(d),
                  },
                  d.status === "sold_out"
                    ? {
                        label: "Mark as available",
                        icon: soldOutIcon,
                        onSelect: () => onToggleStatus(d, "available"),
                      }
                    : {
                        label: "Mark as sold out",
                        icon: soldOutIcon,
                        onSelect: () => onToggleStatus(d, "sold_out"),
                      },
                  d.status === "hidden"
                    ? {
                        label: "Show on guest menu",
                        icon: hideIcon,
                        onSelect: () => onToggleStatus(d, "available"),
                      }
                    : {
                        label: "Hide from guest menu",
                        icon: hideIcon,
                        onSelect: () => onToggleStatus(d, "hidden"),
                      },
                  {
                    label: "Move to category",
                    icon: moveIcon,
                    onSelect: () => {},
                  },
                  {
                    label: "Delete dish",
                    icon: deleteIcon,
                    danger: true,
                    divider: true,
                    onSelect: () => onDelete(d),
                  },
                ]}
                submenu={{
                  trigger: "Move to category",
                  title: "Move to category",
                  options: categories.map((c) => ({
                    label: c.name,
                    current: c.id === d.categoryId,
                    onSelect: () => onMoveCategory(d, c.id),
                  })),
                }}
              />
            </div>
          </div>
        );
      })}

      {dishes.length === 0 && (
        <p className={cn(SUB_TEXT, "py-[24px]")}>
          No dishes match this view. Clear the filter or add dishes.
        </p>
      )}

      <div className="pt-[28px]">
        <Pagination
          page={paged.page}
          pages={paged.pages}
          onPage={paged.setPage}
          total={dishes.length}
          noun={["item", "items"]}
          rows={paged.rows}
          onRows={paged.setRows}
        />
      </div>
    </div>
  );
}

/* ---------------------------- Categories -------------------------- */

function CategoriesTable({
  categories,
  allCategories,
  onAddDish,
}: {
  categories: Category[];
  allCategories: Category[];
  onAddDish: (c: Category) => void;
}) {
  // There is no GET/PATCH/DELETE for categories anywhere in the backend (only POST exists —
  // confirmed by reading menu.routes.go in full). Rename, hide/show, duplicate, delete and
  // reordering all have nothing to persist to, so this table is read-only except "Add a dish".
  // See flagged.md FLAG-15.
  const paged = usePaged(categories);

  const positions = useMemo(() => {
    const map = new Map<string, number>();
    let n = 0;
    allCategories.forEach((c) => {
      if (c.visible) map.set(c.id, ++n);
    });
    return map;
  }, [allCategories]);

  return (
    <div className="flex w-full flex-col">
      <div className={HEADER_ROW}>
        <p className={cn(HEAD_TEXT, "w-[380px] shrink-0")}>Category</p>
        <p className={cn(HEAD_TEXT, "w-[150px] shrink-0")}>Dishes</p>
        <p className={cn(HEAD_TEXT, "w-[180px] shrink-0")}>Available now</p>
        <p className={cn(HEAD_TEXT, "w-[150px] shrink-0")}>Shown on menu</p>
        <div className="h-[20px] min-w-[100px] flex-1" />
      </div>

      {paged.slice.map((c) => {
        const soldOut = c.dishes - c.available;
        const pos = positions.get(c.id);
        return (
          <div key={c.id} className={BODY_ROW}>
            <div className="flex w-[380px] shrink-0 items-center gap-[8px]">
              <Thumb img={c.img} />
              <div className="flex min-w-0 flex-col gap-[2px] whitespace-nowrap">
                <p className={NAME_TEXT}>{c.name}</p>
                <p className={SUB_TEXT}>
                  {pos
                    ? `Shown ${ordinal(pos)} on the guest menu`
                    : "Hidden from guests"}
                </p>
              </div>
            </div>
            <p className={cn(CELL_TEXT, "w-[150px] shrink-0")}>
              {c.dishes} {c.dishes === 1 ? "dish" : "dishes"}
            </p>
            <div className="flex w-[180px] shrink-0 items-center gap-[8px]">
              <p className={CELL_TEXT}>
                {c.available} of {c.dishes}
              </p>
              {soldOut > 0 && (
                <StatusPill tone="pink">{soldOut} sold out</StatusPill>
              )}
            </div>
            <div className="flex w-[150px] shrink-0 items-center">
              <StatusPill tone={c.visible ? "green" : "grey"}>
                {c.visible ? "Visible" : "Hidden"}
              </StatusPill>
            </div>
            <div className="flex min-w-[100px] flex-1 items-center justify-end gap-[8px] whitespace-nowrap">
              <button
                type="button"
                onClick={() => onAddDish(c)}
                className="text-[14px] font-medium leading-[20px] tracking-[-0.056px] text-[var(--color-brand-primary)] hover:underline"
              >
                Add a dish
              </button>
            </div>
          </div>
        );
      })}

      <div className="flex items-start pt-[16px]">
        <p className={cn(SUB_TEXT, "whitespace-nowrap")}>
          Renaming, hiding and reordering categories isn't available yet — the backend has no way
          to save those changes for a category once it's created.
        </p>
      </div>

      <div className="pt-[28px]">
        <Pagination
          page={paged.page}
          pages={paged.pages}
          onPage={paged.setPage}
          total={categories.length}
          noun={["category", "categories"]}
          rows={paged.rows}
          onRows={paged.setRows}
        />
      </div>
    </div>
  );
}

/* ----------------------------- Add-ons ---------------------------- */

/** Blocked: there is no backend route anywhere to create, list, update or delete a variation set
 * or side set (confirmed by reading menu.routes.go in full — VariationSet/SideSet are read-side
 * joins on an item only, with zero owner-facing CRUD). Add-ons has nothing real to show or add.
 * Same inert-with-banner treatment as the checkout screen (Stage A) and the AI-Snap entry screen.
 * See flagged.md FLAG-15. */
function AddOnsTable() {
  return (
    <div className="flex w-full flex-col items-center gap-[12px] rounded-[14px] border border-dashed border-[var(--color-border-subtle)] px-[24px] py-[48px] text-center">
      <p className="text-[16px] font-medium leading-[24px] text-[var(--color-text-primary)]">
        Add-ons aren't available yet
      </p>
      <p className="max-w-[480px] text-[14px] leading-[20px] text-[var(--color-text-muted)]">
        The backend has no way to save add-ons (variation sets or side sets) for a dish yet. This
        tab will come alive once that API exists.
      </p>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Category filter (All items tool)                                    */
/* ------------------------------------------------------------------ */

function CategoryFilter({
  value,
  options,
  onChange,
}: {
  value: string | null;
  options: string[];
  onChange: (v: string | null) => void;
}) {
  const { open, setOpen, triggerRef, panelRef } = usePopover();
  const all = [null, ...options];
  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className={cn(
          "shrink-0 rounded-[999px] px-[12px] py-[8px] text-[14px] font-medium leading-[20px] tracking-[-0.056px] whitespace-nowrap text-[var(--color-text-primary)] transition-colors",
          value || open ? "bg-[#e4e4e1]" : "bg-[#efefed] hover:bg-[#e4e4e1]",
        )}
      >
        {value ?? "All categories"}
      </button>
      {open && (
        <FloatingPanel
          anchor={triggerRef}
          panelRef={panelRef}
          width={200}
          className={ROW_MENU_SHADOW}
        >
          {all.map((o) => (
            <button
              key={o ?? "all"}
              type="button"
              role="menuitemradio"
              aria-checked={o === value}
              onClick={() => {
                onChange(o);
                setOpen(false);
              }}
              className={cn(
                "flex h-[36px] w-full items-center rounded-[8px] px-[10px] text-left text-[14px] font-medium leading-[20px] text-[var(--color-text-primary)] hover:bg-[#ececea]",
                o === value && "bg-[#ececea]",
              )}
            >
              {o ?? "All categories"}
            </button>
          ))}
        </FloatingPanel>
      )}
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Screen                                                              */
/* ------------------------------------------------------------------ */

function downloadCsv(filename: string, rows: string[][]) {
  const csv = rows
    .map((r) => r.map((c) => `"${c.replace(/"/g, '""')}"`).join(","))
    .join("\n");
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

/**
 * @figma-screen Owner · Menu group (detail: items / categories / add-ons)
 * @figma-node   2197:14589
 * @figma-url    https://www.figma.com/design/dsroCp3uKgv0ksHAbiB2en/Servd?node-id=2197-14589
 * @figma-verified 2026-12-18
 * @route /owner/menu/:groupId  (+ /categories, /add-ons — internal tabs, same component)
 * @figma-note The consolidated group screen (NOTE-13): All items 2197:14589, Categories tab
 *   2197:14992, Add-ons tab 2197:15293, Add-dishes-open 2197:15642. Menu settings drawer designed in
 *   section "Menus · Menu settings" (2310:19060). Replaced the old global categories/add-ons/item
 *   screens (now being deleted).
 */
export function OwnerMenuGroupScreen() {
  const { groupId = "" } = useParams();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { toast } = useToast();

  const tab: Tab = pathname.endsWith("/categories")
    ? "categories"
    : pathname.endsWith("/add-ons")
      ? "addons"
      : "all";

  const [group, setGroup] = useState<MenuGroup | null>(null);
  const [items, setItems] = useState<MenuItemView[]>([]);
  const [knownCategories, setKnownCategories] = useState<MenuCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [categoryFilter, setCategoryFilter] = useState<string | null>(null);
  const [filterView, setFilterView] = useState(false);

  const categories = useMemo(
    () => toCategories(items, knownCategories),
    [items, knownCategories],
  );
  const categoryNameById = useMemo(
    () => new Map(categories.map((c) => [c.id, c.name])),
    [categories],
  );
  const dishes = useMemo(
    () => items.map((it) => toDish(it, categoryNameById.get(it.categoryId) ?? "Uncategorized")),
    [items, categoryNameById],
  );
  const addOns: AddOn[] = [];

  const menuName = group?.name ?? "Menu";

  async function loadAll() {
    if (!groupId) return;
    setLoading(true);
    try {
      const [groupsRes, itemsRes, categoriesRes] = await Promise.all([
        apiClient.get<MenuGroup[]>(EP.OWNER_MENU_GROUPS),
        apiClient.get<MenuItemView[]>(EP.OWNER_MENU_GROUP_ITEMS(groupId)),
        apiClient.get<MenuCategory[]>(EP.OWNER_MENU_GROUP_CATEGORIES(groupId)),
      ]);
      setGroup((groupsRes ?? []).find((g) => g.id === groupId) ?? null);
      setItems(itemsRes ?? []);
      setKnownCategories(categoriesRes ?? []);
    } catch (err) {
      toast(err instanceof ApiError ? resolveError(err).message : "Could not load this menu.", "error");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [groupId]);

  async function createCategory(name: string): Promise<MenuCategory | null> {
    if (!groupId) return null;
    try {
      const res = await apiClient.post<MenuCategory>(EP.OWNER_MENU_GROUP_CATEGORIES(groupId), {
        name,
        visible: true,
        sortOrder: knownCategories.length,
      });
      if (res) setKnownCategories((prev) => [...prev, res]);
      return res ?? null;
    } catch (err) {
      toast(err instanceof ApiError ? resolveError(err).message : "Could not create the category.", "error");
      return null;
    }
  }

  async function updateItem(id: string, patch: Partial<MenuItemView>) {
    const current = items.find((i) => i.id === id);
    if (!current) return;
    const next = { ...current, ...patch };
    setItems((prev) => prev.map((i) => (i.id === id ? next : i)));
    try {
      const res = await apiClient.patch<MenuItemView>(EP.OWNER_MENU_ITEM(id), itemToInput(next));
      if (res) setItems((prev) => prev.map((i) => (i.id === id ? res : i)));
    } catch (err) {
      setItems((prev) => prev.map((i) => (i.id === id ? current : i)));
      toast(err instanceof ApiError ? resolveError(err).message : "Could not update the dish.", "error");
    }
  }

  async function deleteItem(id: string, name: string) {
    try {
      await apiClient.delete(EP.OWNER_MENU_ITEM(id));
      setItems((prev) => prev.filter((i) => i.id !== id));
      toast(`${name} deleted`, "info");
    } catch (err) {
      toast(err instanceof ApiError ? resolveError(err).message : "Could not delete the dish.", "error");
    }
  }

  async function duplicateItem(item: MenuItemView) {
    try {
      const res = await apiClient.post<MenuItemView>(EP.OWNER_MENU_GROUP_ITEMS(groupId), {
        ...itemToInput(item),
        name: `${item.name} (copy)`,
      });
      if (res) setItems((prev) => [...prev, res]);
      toast(`${item.name} duplicated`, "success");
    } catch (err) {
      toast(err instanceof ApiError ? resolveError(err).message : "Could not duplicate the dish.", "error");
    }
  }

  const dishCategories = useMemo(
    () => Array.from(new Set(dishes.map((d) => d.category))),
    [dishes],
  );

  // "Filter view" narrows each table to rows that need attention.
  const visibleDishes = useMemo(() => {
    let list = categoryFilter
      ? dishes.filter((d) => d.category === categoryFilter)
      : dishes;
    if (filterView) list = list.filter((d) => d.status !== "available");
    return list;
  }, [dishes, categoryFilter, filterView]);
  const visibleCategories = filterView
    ? categories.filter((c) => !c.visible || c.available < c.dishes)
    : categories;
  const visibleAddOns = filterView
    ? addOns.filter((a) => !a.available)
    : addOns;

  const goTab = (t: Tab) => {
    const path =
      t === "categories"
        ? ROUTES.OWNER.MENU_GROUP_CATEGORIES.absPath
        : t === "addons"
          ? ROUTES.OWNER.MENU_GROUP_ADDONS.absPath
          : ROUTES.OWNER.MENU_GROUP.absPath;
    setFilterView(false);
    navigate(path.replace(":groupId", groupId));
  };

  const addManually = (categoryName?: string) =>
    navigate(ROUTES.OWNER.MENU_ADD_MANUAL.absPath, {
      state: { menuName, groupId, category: categoryName },
    });
  const aiSnap = () =>
    navigate(ROUTES.OWNER.MENU_AI_SNAP_PHOTOS.absPath, {
      state: { menuName, groupId },
    });

  const download = () => {
    if (tab === "all") {
      downloadCsv("lunch-menu-items.csv", [
        ["Item", "Category", "Variations", "Price", "Prep time", "Status"],
        ...visibleDishes.map((d) => [
          d.name,
          d.category,
          d.variations,
          d.price,
          d.prep,
          d.status,
        ]),
      ]);
    } else if (tab === "categories") {
      downloadCsv("lunch-menu-categories.csv", [
        ["Category", "Dishes", "Available", "Show on menu"],
        ...visibleCategories.map((c) => [
          c.name,
          String(c.dishes),
          String(c.available),
          c.visible ? "Yes" : "No",
        ]),
      ]);
    } else {
      downloadCsv("lunch-menu-add-ons.csv", [
        ["Add-on", "Price", "Used on", "Status"],
        ...visibleAddOns.map((a) => [
          a.name,
          a.price,
          a.usedOn.join("; "),
          a.available ? "Available" : "Sold out",
        ]),
      ]);
    }
    toast("Download started", "success");
  };

  const tabs: { id: Tab; label: string; count: number }[] = [
    { id: "all", label: "All items", count: dishes.length },
    { id: "categories", label: "Categories", count: categories.length },
    { id: "addons", label: "Add-ons", count: addOns.length },
  ];

  if (loading) {
    return (
      <OwnerShell pageTitle="Menus">
        <div className="flex min-h-full flex-col px-[24px] pb-[24px] pt-[48px] lg:px-[96px]">
          <p className="text-[14px] text-[var(--color-text-muted)]">Loading menu…</p>
        </div>
      </OwnerShell>
    );
  }

  if (!group) {
    return (
      <OwnerShell pageTitle="Menus">
        <div className="flex min-h-full flex-col px-[24px] pb-[24px] pt-[48px] lg:px-[96px]">
          <p className="text-[14px] text-[var(--color-text-muted)]">
            This menu couldn't be found.{" "}
            <button
              type="button"
              onClick={() => navigate(ROUTES.OWNER.MENU.absPath)}
              className="font-medium text-[var(--color-brand-primary)] hover:underline"
            >
              Back to menus
            </button>
          </p>
        </div>
      </OwnerShell>
    );
  }

  return (
    <OwnerShell pageTitle={`Menus · ${menuName}`}>
      <div className="flex min-h-full flex-col px-[24px] pb-[24px] pt-[48px] lg:px-[96px]">
        <div className="mx-auto flex w-full max-w-[1200px] flex-col gap-[28px]">
          {/* Page header */}
          <div className="flex w-full flex-wrap items-center gap-y-[16px]">
            <div className="flex min-w-0 flex-1 flex-col gap-[10px]">
              <nav
                aria-label="Breadcrumb"
                className="flex items-start gap-[8px] text-[14px] leading-[20px] whitespace-nowrap"
              >
                <button
                  type="button"
                  onClick={() => navigate(ROUTES.OWNER.MENU.absPath)}
                  className="text-[var(--color-text-muted)] transition-colors hover:text-[var(--color-text-primary)]"
                >
                  Menus
                </button>
                <span
                  className="text-[var(--color-text-muted)]"
                  aria-hidden="true"
                >
                  ›
                </span>
                <span
                  className="font-medium text-[var(--color-text-primary)]"
                  aria-current="page"
                >
                  {menuName}
                </span>
              </nav>
              <div className="flex items-center gap-[12px]">
                <h1 className="text-[44px] font-medium leading-[52px] tracking-[-1.1px] whitespace-nowrap text-[var(--color-text-primary)]">
                  {menuName}
                </h1>
                {group.live ? (
                  <span className="flex shrink-0 items-center rounded-[999px] bg-[#ecf7f0] px-[10px] py-[5px] text-[13px] font-medium leading-[18px] text-[#11632f]">
                    Live
                  </span>
                ) : (
                  <span className="flex shrink-0 items-center rounded-[999px] bg-[#efefed] px-[10px] py-[5px] text-[13px] font-medium leading-[18px] text-[var(--color-text-muted)]">
                    Not live
                  </span>
                )}
              </div>
              <div className="flex flex-wrap items-start gap-[8px]">
                <MetaPill icon={metaClockIcon}>
                  {JSON.parse(group.schedule || "[]").length === 0 ? "Always shown" : "Scheduled"}
                </MetaPill>
              </div>
            </div>
            <div className="flex shrink-0 items-start gap-[8px]">
              <OutlinePill
                icon={eyeIcon}
                onClick={() => navigate(ROUTES.CUSTOMER.MENU.absPath)}
              >
                Preview as guest
              </OutlinePill>
              <OutlinePill
                icon={settingsIcon}
                onClick={() => toast("Menu settings are coming soon", "info")}
              >
                Settings
              </OutlinePill>
              <AddDishesButton onTypeIn={() => addManually()} onSnap={aiSnap} />
            </div>
          </div>

          {/* Tabs and tools */}
          <div className="flex w-full flex-wrap items-end gap-x-[24px] gap-y-[12px]">
            <div
              role="tablist"
              aria-label="Menu sections"
              className="flex min-w-0 flex-1 items-start gap-[8px] border-b border-[var(--color-border-subtle)]"
            >
              {tabs.map((t) => {
                const active = t.id === tab;
                return (
                  <button
                    key={t.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => goTab(t.id)}
                    className={cn(
                      "-mb-px flex shrink-0 items-center gap-[8px] border-b-2 px-[6px] pb-[10px] pt-[8px] text-[14px] font-medium leading-[20px] tracking-[-0.056px] whitespace-nowrap transition-colors",
                      active
                        ? "border-[var(--color-text-primary)] text-[var(--color-text-primary)]"
                        : "border-transparent text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)]",
                    )}
                  >
                    {t.label}
                    <span className="rounded-[99px] bg-[#efefed] px-[7px] py-px text-[11px] font-semibold leading-[14px] tracking-[-0.044px] text-[var(--color-text-muted)]">
                      {t.count}
                    </span>
                  </button>
                );
              })}
            </div>
            <div className="flex shrink-0 items-start gap-[8px]">
              {tab === "all" && (
                <CategoryFilter
                  value={categoryFilter}
                  options={dishCategories}
                  onChange={setCategoryFilter}
                />
              )}
              {tab === "categories" && (
                <NewPill
                  onClick={() => {
                    void createCategory("New category").then((res) => {
                      if (res) toast("Category added. Use Edit to rename it.", "success");
                    });
                  }}
                >
                  {"+  New category"}
                </NewPill>
              )}
              <ToolPill
                active={filterView}
                onClick={() => setFilterView((v) => !v)}
              >
                {filterView ? "Needs attention" : "Filter view"}
              </ToolPill>
              <ToolPill onClick={download}>Download</ToolPill>
            </div>
          </div>

          {/* Table */}
          <div role="tabpanel" className="w-full overflow-x-auto">
            <div className="min-w-[996px]">
              {tab === "all" && (
                <AllItemsTable
                  dishes={visibleDishes}
                  categories={categories}
                  onEdit={(d) =>
                    navigate(ROUTES.OWNER.MENU_ADD_MANUAL.absPath, {
                      state: { menuName, groupId, dishId: d.id },
                    })
                  }
                  onToggleStatus={(d, status) => void updateItem(d.id, { status })}
                  onDelete={(d) => void deleteItem(d.id, d.name)}
                  onDuplicate={(d) => void duplicateItem(d.raw)}
                  onMoveCategory={(d, categoryId) => void updateItem(d.id, { categoryId })}
                />
              )}
              {tab === "categories" && (
                <CategoriesTable
                  categories={visibleCategories}
                  allCategories={categories}
                  onAddDish={(c) => addManually(c.name)}
                />
              )}
              {tab === "addons" && <AddOnsTable />}
            </div>
          </div>
        </div>
      </div>
    </OwnerShell>
  );
}
