import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { ROUTES } from "@shared/constants/routes";
import { cn } from "@shared/utils/cn";
import { Switch } from "@ui/primitives/switch";
import { apiClient } from "@shared/services/api-client";
import { EP } from "@shared/constants/endpoints";
import { ApiError } from "@shared/types/api-error";
import { resolveError } from "@shared/api/codes";
import { useToast } from "@shared/context/toast-context";
import type { MenuCategory, MenuGroup, MenuItemView } from "../types/menu";
import closeIcon from "@ui/assets/menu-manual/close.svg";
import chevronDown16 from "@ui/assets/menu-manual/chevron-down.svg";
import chevronDown18 from "@ui/assets/menu-manual/chevron-down-18.svg";
import addPhotoIcon from "@ui/assets/menu-manual/add-photo.svg";

/* ── Data ─────────────────────────────────────────────────────────── */

/** A single dish being entered. Variations and add-ons are left out entirely: the backend has no
 * create route for either a variation set or a side set anywhere (confirmed by reading
 * menu.routes.go in full), so there's nothing to persist them to yet — see flagged.md FLAG-15.
 * Every item here gets a single flat price via `basePriceMinor` instead. */
interface MenuItemForm {
  id: string;
  name: string;
  category: string;
  prepTime: string;
  description: string;
  price: string;
  available: boolean;
  photo: string | null;
  extraPhotos: string[];
}

const PREP_TIMES = [
  "5 mins",
  "10 mins",
  "15 mins",
  "20 mins",
  "25 mins",
  "30 mins",
  "45 mins",
  "60 mins",
];

let uid = 0;
const nextId = () => `row-${++uid}`;

function emptyItem(): MenuItemForm {
  return {
    id: nextId(),
    name: "",
    category: "",
    prepTime: "15 mins",
    description: "",
    price: "",
    available: true,
    photo: null,
    extraPhotos: [],
  };
}

function prepMinutesFromLabel(label: string): number | null {
  const n = parseInt(label, 10);
  return Number.isFinite(n) ? n : null;
}

function priceToMinor(price: string): number | null {
  const n = Number(price.replace(/,/g, ""));
  if (!Number.isFinite(n) || n <= 0) return null;
  return Math.round(n * 100);
}

function summary(item: MenuItemForm): string {
  return [
    item.category || "No category",
    item.price && `₦${item.price}`,
    item.prepTime,
  ]
    .filter(Boolean)
    .join(" · ");
}

/* ── Shared field styles ──────────────────────────────────────────── */

const LABEL =
  "text-[14px] font-medium leading-[20px] tracking-[-0.056px] text-[var(--color-text-primary)]";
const INPUT_BOX =
  "h-[40px] w-full rounded-[8px] border border-[var(--color-border-subtle)] bg-[var(--color-panel-bg)] px-[12px] text-[14px] leading-[20px] tracking-[-0.056px] text-[var(--color-text-primary)] outline-none transition-colors placeholder:text-[var(--color-text-disabled)] focus:border-[var(--color-brand-primary)]";
const DRAG =
  "select-none text-[14px] leading-[20px] tracking-[-0.056px] text-[var(--color-text-muted)] cursor-grab";

/* ── Pieces ───────────────────────────────────────────────────────── */

function SelectField({
  id,
  value,
  options,
  onChange,
}: Readonly<{
  id: string;
  value: string;
  options: string[];
  onChange: (v: string) => void;
}>) {
  return (
    <div className="relative w-full">
      <select
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={cn(INPUT_BOX, "cursor-pointer appearance-none pr-[34px]")}
      >
        {options.map((o) => (
          <option key={o}>{o}</option>
        ))}
      </select>
      <img
        src={chevronDown16}
        alt=""
        width={16}
        height={16}
        className="pointer-events-none absolute right-[12px] top-1/2 block size-[16px] -translate-y-1/2"
      />
    </div>
  );
}

function CategoryField({
  id,
  value,
  categories,
  onChange,
  onCreate,
}: Readonly<{
  id: string;
  value: string;
  categories: MenuCategory[];
  onChange: (v: string) => void;
  onCreate: (name: string) => void;
}>) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function onDown(e: MouseEvent) {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const filtered = categories.filter((c) =>
    c.name.toLowerCase().includes(query.trim().toLowerCase()),
  );
  const canCreate = query.trim().length > 0 && !categories.some((c) => c.name.toLowerCase() === query.trim().toLowerCase());

  return (
    <div ref={ref} className="relative w-full">
      <button
        id={id}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className={cn(
          INPUT_BOX,
          "flex items-center gap-[6px] text-left",
          open && "border-[var(--color-brand-primary)]",
        )}
      >
        <span
          className={cn(
            "flex-1 truncate",
            !value && "text-[var(--color-text-disabled)]",
          )}
        >
          {value || "Choose a category"}
        </span>
        <img
          src={chevronDown16}
          alt=""
          width={16}
          height={16}
          className="block size-[16px] shrink-0"
        />
      </button>

      {open && (
        <div className="absolute left-0 top-[calc(100%+4px)] z-20 flex w-[300px] flex-col rounded-[10px] border border-[var(--color-border-subtle)] bg-[var(--color-panel-bg)] py-[6px] drop-shadow-[0px_8px_12px_rgba(0,0,0,0.12)]">
          <div className="border-b border-[var(--color-border-subtle)] px-[12px] py-[8px]">
            <input
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search or create a category"
              aria-label="Search categories"
              className="w-full bg-transparent text-[13px] leading-[18px] tracking-[-0.026px] text-[var(--color-text-primary)] outline-none placeholder:text-[var(--color-text-muted)]"
            />
          </div>
          <div role="listbox" aria-label="Categories">
            {filtered.map((c) => {
              const selected = c.name === value;
              return (
                <button
                  key={c.id}
                  type="button"
                  role="option"
                  aria-selected={selected}
                  onClick={() => {
                    onChange(c.name);
                    setOpen(false);
                    setQuery("");
                  }}
                  className={cn(
                    "flex w-full items-center gap-[8px] px-[12px] py-[8px] text-left",
                    selected
                      ? "bg-[#dce6fb]"
                      : "hover:bg-[var(--color-page-bg)]",
                  )}
                >
                  <span
                    className={cn(
                      "flex-1 text-[14px] leading-[20px] tracking-[-0.056px]",
                      selected
                        ? "font-semibold text-[var(--color-brand-primary)]"
                        : "text-[var(--color-text-primary)]",
                    )}
                  >
                    {c.name}
                  </span>
                </button>
              );
            })}
          </div>
          {canCreate && (
            <button
              type="button"
              onClick={() => {
                onCreate(query.trim());
                setOpen(false);
                setQuery("");
              }}
              className="border-t border-[var(--color-border-subtle)] px-[12px] pb-[6px] pt-[10px] text-left text-[14px] font-medium leading-[20px] tracking-[-0.056px] text-[var(--color-brand-primary)] whitespace-pre hover:underline"
            >
              {`+  Create "${query.trim()}"`}
            </button>
          )}
        </div>
      )}
    </div>
  );
}


const Divider = () => (
  <div className="h-px w-full shrink-0 bg-[var(--color-border-subtle)]" />
);

function PhotoPicker({
  photo,
  extraPhotos,
  onPhoto,
  onExtra,
}: Readonly<{
  photo: string | null;
  extraPhotos: string[];
  onPhoto: (url: string) => void;
  onExtra: (index: number, url: string) => void;
}>) {
  const mainRef = useRef<HTMLInputElement>(null);
  const extraRefs = [
    useRef<HTMLInputElement>(null),
    useRef<HTMLInputElement>(null),
  ];

  const read = (file: File | undefined, cb: (url: string) => void) => {
    if (file) cb(URL.createObjectURL(file));
  };

  return (
    <div className="flex shrink-0 flex-col gap-[8px]">
      <input
        ref={mainRef}
        type="file"
        accept="image/*"
        hidden
        onChange={(e) => read(e.target.files?.[0], onPhoto)}
      />
      {photo ? (
        <button
          type="button"
          onClick={() => mainRef.current?.click()}
          className="relative size-[176px] overflow-hidden rounded-[12px]"
        >
          <img
            src={photo}
            alt=""
            className="absolute inset-0 size-full rounded-[12px] object-cover"
          />
          <span className="absolute left-[10px] top-[142px] rounded-[99px] bg-[rgba(0,0,0,0.6)] px-[10px] py-[4px] text-[11px] font-semibold leading-[14px] tracking-[-0.044px] text-white">
            Change photo
          </span>
        </button>
      ) : (
        <button
          type="button"
          onClick={() => mainRef.current?.click()}
          className="flex size-[176px] flex-col items-center justify-center gap-[6px] rounded-[12px] border border-dashed border-[var(--color-border-subtle)] hover:bg-[var(--color-page-bg)]"
        >
          <img
            src={addPhotoIcon}
            alt=""
            width={18}
            height={18}
            className="block size-[18px]"
          />
          <span className="text-[13px] leading-[18px] tracking-[-0.026px] text-[var(--color-text-muted)]">
            Add photo
          </span>
        </button>
      )}
      <div className="flex gap-[8px]">
        {extraRefs.map((ref, i) => (
          <div key={i}>
            <input
              ref={ref}
              type="file"
              accept="image/*"
              hidden
              onChange={(e) =>
                read(e.target.files?.[0], (url) => onExtra(i, url))
              }
            />
            <button
              type="button"
              aria-label="Add another photo"
              onClick={() => ref.current?.click()}
              className={cn(
                "relative flex h-[56px] w-[84px] items-center justify-center overflow-hidden rounded-[8px]",
                extraPhotos[i]
                  ? ""
                  : "border border-dashed border-[var(--color-border-subtle)] hover:bg-[var(--color-page-bg)]",
              )}
            >
              {extraPhotos[i] ? (
                <img
                  src={extraPhotos[i]}
                  alt=""
                  className="absolute inset-0 size-full object-cover"
                />
              ) : (
                <img
                  src={addPhotoIcon}
                  alt=""
                  width={18}
                  height={18}
                  className="block size-[18px]"
                />
              )}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

function ExpandedItem({
  item,
  index,
  canRemove,
  categories,
  onChange,
  onRemove,
  onCreateCategory,
}: Readonly<{
  item: MenuItemForm;
  index: number;
  canRemove: boolean;
  categories: MenuCategory[];
  onChange: (patch: Partial<MenuItemForm>) => void;
  onRemove: () => void;
  onCreateCategory: (name: string) => void;
}>) {
  const f = (name: string) => `${item.id}-${name}`;

  return (
    <div className="flex w-full flex-col gap-[22px] rounded-[14px] border-[1.5px] border-[var(--color-brand-primary)] p-[24px]">
      <div className="flex w-full items-center text-[14px] leading-[20px] tracking-[-0.056px]">
        <p className="flex-1 text-[var(--color-text-muted)]">
          Item {index + 1}
        </p>
        {canRemove && (
          <button
            type="button"
            onClick={onRemove}
            className="font-medium text-[var(--color-text-danger)] hover:underline"
          >
            Remove item
          </button>
        )}
      </div>

      <div className="flex w-full items-start gap-[20px]">
        <PhotoPicker
          photo={item.photo}
          extraPhotos={item.extraPhotos}
          onPhoto={(photo) => onChange({ photo })}
          onExtra={(i, url) => {
            const extraPhotos = [...item.extraPhotos];
            extraPhotos[i] = url;
            onChange({ extraPhotos });
          }}
        />

        <div className="flex min-w-0 flex-1 flex-col gap-[14px]">
          <div className="flex w-full flex-col gap-[6px]">
            <label htmlFor={f("name")} className={LABEL}>
              Item name
            </label>
            <input
              id={f("name")}
              value={item.name}
              onChange={(e) => onChange({ name: e.target.value })}
              placeholder="e.g. Catfish peppersoup"
              className={INPUT_BOX}
            />
          </div>
          <div className="flex w-full gap-[12px]">
            <div className="flex min-w-0 flex-1 flex-col gap-[6px]">
              <label htmlFor={f("category")} className={LABEL}>
                Category
              </label>
              <CategoryField
                id={f("category")}
                value={item.category}
                categories={categories}
                onChange={(category) => onChange({ category })}
                onCreate={onCreateCategory}
              />
            </div>
            <div className="flex min-w-0 flex-1 flex-col gap-[6px]">
              <label htmlFor={f("prep")} className={LABEL}>
                Prep time
              </label>
              <SelectField
                id={f("prep")}
                value={item.prepTime}
                options={PREP_TIMES}
                onChange={(prepTime) => onChange({ prepTime })}
              />
            </div>
          </div>
          <div className="flex w-full gap-[12px]">
            <div className="flex min-w-0 flex-1 flex-col gap-[6px]">
              <label htmlFor={f("price")} className={LABEL}>
                Price
              </label>
              <label className="flex h-[40px] w-full items-center gap-[6px] rounded-[8px] border border-[var(--color-border-subtle)] bg-[var(--color-panel-bg)] px-[12px] text-[14px] leading-[20px] tracking-[-0.056px] transition-colors focus-within:border-[var(--color-brand-primary)]">
                <span className="text-[var(--color-text-muted)]">₦</span>
                <input
                  id={f("price")}
                  value={item.price}
                  onChange={(e) =>
                    onChange({ price: e.target.value.replace(/[^\d.,]/g, "") })
                  }
                  placeholder="0.00"
                  inputMode="decimal"
                  className="min-w-0 flex-1 bg-transparent text-[var(--color-text-primary)] outline-none placeholder:text-[var(--color-text-disabled)]"
                />
              </label>
            </div>
          </div>
          <div className="flex w-full flex-col gap-[6px]">
            <label htmlFor={f("desc")} className="flex items-center gap-[4px]">
              <span className={LABEL}>Description</span>
              <span className="text-[13px] leading-[18px] tracking-[-0.026px] text-[var(--color-text-muted)]">
                (optional)
              </span>
            </label>
            <textarea
              id={f("desc")}
              value={item.description}
              onChange={(e) => onChange({ description: e.target.value })}
              placeholder="What’s in it, how it’s made"
              className={cn(INPUT_BOX, "h-[64px] resize-none pt-[10px]")}
            />
          </div>
        </div>
      </div>

      <div className="flex w-full items-center gap-[12px] rounded-[10px] bg-[var(--color-page-bg)] px-[16px] py-[14px]">
        <div className="flex min-w-0 flex-1 flex-col gap-[2px]">
          <p className="text-[14px] leading-[20px] tracking-[-0.056px] text-[var(--color-text-primary)]">
            Available to order
          </p>
          <p className="text-[13px] leading-[18px] tracking-[-0.026px] text-[var(--color-text-muted)]">
            Turn off to mark it sold out. Guests will see it greyed out.
          </p>
        </div>
        <Switch
          checked={item.available}
          onCheckedChange={(available) => onChange({ available })}
          aria-label="Available to order"
        />
      </div>

      <p className="text-[13px] leading-[18px] tracking-[-0.026px] text-[var(--color-text-muted)]">
        Variations and add-ons aren't supported yet — the backend has no way to save them for a
        dish.
      </p>
    </div>
  );
}

function CollapsedItem({
  item,
  onEdit,
}: Readonly<{ item: MenuItemForm; onEdit: () => void }>) {
  return (
    <div className="flex w-full items-center gap-[14px] rounded-[14px] border border-[var(--color-border-subtle)] px-[20px] py-[16px]">
      <span aria-hidden="true" className={DRAG}>
        ⠿
      </span>
      {item.photo ? (
        <img
          src={item.photo}
          alt=""
          className="size-[48px] shrink-0 rounded-[10px] object-cover"
        />
      ) : (
        <span className="flex size-[48px] shrink-0 items-center justify-center rounded-[10px] bg-[#efefed]">
          <img
            src={addPhotoIcon}
            alt=""
            width={18}
            height={18}
            className="block size-[18px]"
          />
        </span>
      )}
      <button
        type="button"
        onClick={onEdit}
        className="flex min-w-0 flex-1 flex-col gap-[2px] text-left"
      >
        <span className="truncate text-[15px] leading-[20px] tracking-[-0.06px] text-[var(--color-text-primary)]">
          {item.name || "Untitled item"}
        </span>
        <span className="truncate text-[13px] leading-[18px] tracking-[-0.026px] text-[var(--color-text-muted)]">
          {summary(item)}
        </span>
      </button>
      <button
        type="button"
        onClick={onEdit}
        className="flex items-center gap-[14px] text-[14px] font-medium leading-[20px] tracking-[-0.056px] text-[var(--color-brand-primary)]"
      >
        <span className="hover:underline">Edit</span>
        <img
          src={chevronDown18}
          alt=""
          width={18}
          height={18}
          className="block size-[18px]"
        />
      </button>
    </div>
  );
}

/* ── Screen ───────────────────────────────────────────────────────── */

/**
 * @figma-screen Owner · Menu · Add menu · Enter manually
 * @figma-node   2216:18628
 * @figma-url    https://www.figma.com/design/dsroCp3uKgv0ksHAbiB2en/Servd?node-id=2216-18628
 * @figma-verified 2026-12-18
 * @route /owner/menu/add/manual
 * @figma-note Add dishes by hand. Newer frame 2216:18628 (older 190:8167); pick-category variant
 *   196:48408. This is the real, live manual-add screen (NOTE-13 disambiguated it from the deleted
 *   owner-menu-manual-add-screen.tsx).
 */
export function OwnerMenuAddManualScreen() {
  const navigate = useNavigate();
  const location = useLocation();
  const { toast } = useToast();
  const state = location.state as { menuName?: string; groupId?: string; category?: string } | null;
  const initialName = state?.menuName ?? "Lunch menu";

  const [menuName, setMenuName] = useState(initialName);
  const [groupId, setGroupId] = useState<string | null>(state?.groupId ?? null);
  const [categories, setCategories] = useState<MenuCategory[]>([]);
  const [items, setItems] = useState<MenuItemForm[]>(() => {
    const first = emptyItem();
    if (state?.category) first.category = state.category;
    return [first];
  });
  const [expandedId, setExpandedId] = useState<string>(items[0].id);
  const [saving, setSaving] = useState(false);

  const displayName = menuName.trim() || "Untitled menu";

  useEffect(() => {
    if (!groupId) return;
    void apiClient
      .get<MenuCategory[]>(EP.OWNER_MENU_GROUP_CATEGORIES(groupId))
      .then((res) => setCategories(res ?? []))
      .catch(() => {});
  }, [groupId]);

  function updateItem(id: string, patch: Partial<MenuItemForm>) {
    setItems((prev) =>
      prev.map((it) => (it.id === id ? { ...it, ...patch } : it)),
    );
  }

  function removeItem(id: string) {
    setItems((prev) => {
      const next = prev.filter((it) => it.id !== id);
      if (expandedId === id && next.length) setExpandedId(next[0].id);
      return next;
    });
  }

  function addItem() {
    const item = emptyItem();
    setItems((prev) => [...prev, item]);
    setExpandedId(item.id);
  }

  async function ensureGroup(): Promise<string | null> {
    if (groupId) return groupId;
    try {
      const res = await apiClient.post<MenuGroup>(EP.OWNER_MENU_GROUPS, { name: displayName });
      if (res) {
        setGroupId(res.id);
        return res.id;
      }
      return null;
    } catch (err) {
      toast(err instanceof ApiError ? resolveError(err).message : "Could not create the menu.", "error");
      return null;
    }
  }

  function createCategoryForItem(itemId: string, name: string) {
    updateItem(itemId, { category: name });
    if (!categories.some((c) => c.name.toLowerCase() === name.toLowerCase())) {
      setCategories((prev) => [...prev, { id: `pending-${name}`, name, visible: true, sortOrder: prev.length }]);
    }
  }

  async function publish() {
    const incomplete = items.filter((it) => !it.name.trim() || !it.category.trim() || !priceToMinor(it.price));
    if (incomplete.length > 0) {
      toast("Every dish needs a name, category and price.", "error");
      return;
    }
    setSaving(true);
    try {
      const gid = await ensureGroup();
      if (!gid) return;
      // Resolve each category exactly once per publish, independent of React's async state
      // updates (reading `categories` fresh on every loop iteration would miss a category this
      // same loop just created, since setCategories hasn't re-rendered yet — this bit a real bug
      // where resolveCategoryId's "already exists" check matched its own `pending-` placeholder
      // and returned that fake id instead of ever calling the real create endpoint).
      const resolvedByName = new Map<string, string>(
        categories.filter((c) => !c.id.startsWith("pending-")).map((c) => [c.name.toLowerCase(), c.id]),
      );
      for (const item of items) {
        const key = item.category.toLowerCase();
        let categoryId = resolvedByName.get(key) ?? null;
        if (!categoryId) {
          try {
            const res = await apiClient.post<MenuCategory>(EP.OWNER_MENU_GROUP_CATEGORIES(gid), {
              name: item.category,
              visible: true,
              sortOrder: resolvedByName.size,
            });
            if (res) {
              categoryId = res.id;
              resolvedByName.set(key, res.id);
              setCategories((prev) => [
                ...prev.filter((c) => c.name.toLowerCase() !== key),
                res,
              ]);
            }
          } catch (err) {
            toast(err instanceof ApiError ? resolveError(err).message : "Could not create the category.", "error");
          }
        }
        if (!categoryId) continue;
        await apiClient.post<MenuItemView>(EP.OWNER_MENU_GROUP_ITEMS(gid), {
          categoryId,
          name: item.name,
          tag: null,
          description: item.description || null,
          photoUrl: null,
          prepMinutes: prepMinutesFromLabel(item.prepTime),
          popular: false,
          status: item.available ? "available" : "sold_out",
          basePriceMinor: priceToMinor(item.price),
          variationSetId: null,
          sideSetId: null,
          sortOrder: 0,
        });
      }
      toast(`${items.length === 1 ? "Dish" : "Dishes"} added to ${displayName}`, "success");
      navigate(ROUTES.OWNER.MENU_GROUP.absPath.replace(":groupId", gid));
    } catch (err) {
      toast(err instanceof ApiError ? resolveError(err).message : "Could not save these dishes.", "error");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col items-center bg-[var(--color-panel-bg)] pb-[96px]">
      <header className="sticky top-0 z-30 flex w-full items-center gap-[12px] border-b border-[var(--color-border-subtle)] bg-[var(--color-panel-bg)] px-[24px] py-[14px]">
        <button
          type="button"
          aria-label="Close"
          onClick={() => navigate(ROUTES.OWNER.MENU_ADD.absPath)}
          className="size-[32px] shrink-0 rounded-[8px] hover:bg-[var(--color-page-bg)]"
        >
          <img
            src={closeIcon}
            alt=""
            width={32}
            height={32}
            className="block size-[32px]"
          />
        </button>
        <p className="min-w-0 flex-1 truncate text-[14px] leading-[20px] tracking-[-0.056px] text-[var(--color-text-muted)]">
          {displayName} · Add dishes manually
        </p>
        <button
          type="button"
          onClick={() => navigate(ROUTES.OWNER.MENU.absPath)}
          className="shrink-0 rounded-[999px] border border-[var(--color-border-subtle)] px-[14px] py-[8px] text-[14px] font-medium leading-[20px] tracking-[-0.056px] text-[var(--color-text-primary)] transition-colors hover:bg-[var(--color-page-bg)]"
        >
          Cancel
        </button>
        <button
          type="button"
          disabled={saving}
          onClick={() => void publish()}
          className="shrink-0 rounded-[999px] bg-[var(--color-brand-primary)] px-[14px] py-[8px] text-[14px] font-medium leading-[20px] tracking-[-0.056px] text-white transition-opacity hover:opacity-90 disabled:opacity-60"
        >
          {saving ? "Publishing…" : `Publish to ${displayName}`}
        </button>
      </header>

      <main className="flex w-[760px] max-w-[calc(100%-48px)] flex-col gap-[28px] pt-[48px]">
        <div className="flex w-full flex-col gap-[6px]">
          <h1 className="text-[34px] font-medium leading-[42px] tracking-[-0.85px] text-[var(--color-text-primary)]">
            Add menu items
          </h1>
          <p className="text-[15px] leading-[20px] tracking-[-0.06px] text-[var(--color-text-muted)]">
            Add each dish your guests can order, with photos, sizes and extras.
          </p>
        </div>

        <div className="flex w-full flex-col gap-[6px]">
          <label htmlFor="menu-name" className={LABEL}>
            Menu name
          </label>
          <input
            id="menu-name"
            value={menuName}
            onChange={(e) => setMenuName(e.target.value)}
            placeholder="Lunch menu"
            className={INPUT_BOX}
          />
        </div>

        <Divider />

        <div className="flex w-full items-center">
          <p className="flex-1 text-[16px] font-medium leading-[24px] tracking-[-0.096px] text-[var(--color-text-primary)]">
            Items ({items.length})
          </p>
          <p className="text-[13px] leading-[18px] tracking-[-0.026px] text-[var(--color-text-muted)]">
            Drag to reorder
          </p>
        </div>

        {items.map((item, i) =>
          item.id === expandedId ? (
            <ExpandedItem
              key={item.id}
              item={item}
              index={i}
              canRemove={items.length > 1}
              categories={categories}
              onChange={(patch) => updateItem(item.id, patch)}
              onRemove={() => removeItem(item.id)}
              onCreateCategory={(name) => createCategoryForItem(item.id, name)}
            />
          ) : (
            <CollapsedItem
              key={item.id}
              item={item}
              onEdit={() => setExpandedId(item.id)}
            />
          ),
        )}

        <button
          type="button"
          onClick={addItem}
          className="flex w-full justify-center rounded-[14px] border-[1.5px] border-dashed border-[var(--color-brand-primary)] bg-[#dce6fb] py-[18px] text-[14px] font-medium leading-[20px] tracking-[-0.056px] text-[var(--color-brand-primary)] whitespace-pre transition-opacity hover:opacity-90"
        >
          {"+  Add another item"}
        </button>
      </main>
    </div>
  );
}
