import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { MoreHorizontal, Search } from '@icons'
import { OwnerShell } from '../layout/owner-shell'
import { ROUTES } from '@shared/constants/routes'
import { apiClient } from '@shared/services/api-client'
import { EP } from '@shared/constants/endpoints'
import { ApiError } from '@shared/types/api-error'
import { resolveError } from '@shared/api/codes'
import { useToast } from '@shared/context/toast-context'
import { Switch } from '@ui/primitives/switch'
import type { MenuGroup, MenuItemView } from '../types/menu'
import { groupToInput } from '../types/menu'

function GroupRowMenu({
  onOpen,
  onDelete,
}: {
  onOpen: () => void
  onDelete: () => void
}) {
  const [open, setOpen] = useState(false)
  return (
    <div className="relative">
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation()
          setOpen((v) => !v)
        }}
        className="w-[28px] h-[28px] flex items-center justify-center rounded-[6px] hover:bg-[var(--color-page-bg)] text-[var(--color-text-muted)] transition-colors"
      >
        <MoreHorizontal size={15} />
      </button>
      {open && (
        <>
          <div className="fixed inset-0 z-10" onClick={() => setOpen(false)} />
          <div className="absolute right-0 top-[32px] z-20 w-[192px] bg-[var(--color-panel-bg)] border border-[var(--color-border-subtle)] rounded-[12px] shadow-lg overflow-hidden py-[6px]">
            <button
              type="button"
              onClick={(e) => { e.stopPropagation(); onOpen(); setOpen(false) }}
              className="w-full text-left px-[16px] py-[9px] text-[13px] text-[var(--color-text-primary)] hover:bg-[var(--color-page-bg)] transition-colors"
            >
              Open menu
            </button>
            <div className="border-t border-[var(--color-border-subtle)] my-[4px]" />
            <button
              type="button"
              onClick={(e) => { e.stopPropagation(); onDelete(); setOpen(false) }}
              className="w-full text-left px-[16px] py-[9px] text-[13px] text-[#c4282d] hover:bg-[#fde8e8] transition-colors"
            >
              Delete menu
            </button>
          </div>
        </>
      )}
    </div>
  )
}

function GroupThumb({ color }: { color: string | null }) {
  const pastel: Record<string, string> = {
    '#F59E0B': '#fcebcf',
    '#6366F1': '#ece6fb',
    '#10B981': '#ddf3e4',
    '#F43F5E': '#fbe1ec',
    '#3B82F6': '#dbeafe',
    '#8B5CF6': '#ece6fb',
    '#EC4899': '#fbe1ec',
    '#14B8A6': '#ccfbf1',
  }
  const stroke = color ?? '#6B8FF2'
  const bg = (color && pastel[color]) ?? '#f0f0f0'
  return (
    <div
      className="w-[40px] h-[40px] rounded-[10px] shrink-0 flex items-center justify-center"
      style={{ backgroundColor: bg }}
    >
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke={stroke} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 002-2V2" />
        <path d="M7 2v20" />
        <path d="M21 15V2a5 5 0 00-5 5v6h3.5" />
        <path d="M19.5 13V22" />
      </svg>
    </div>
  )
}

function scheduleLabel(schedule: string): string {
  try {
    const parsed = JSON.parse(schedule)
    if (Array.isArray(parsed) && parsed.length === 0) return 'Always'
    return 'Scheduled'
  } catch {
    return 'Always'
  }
}

function GroupRow({
  group,
  itemCount,
  categoryCount,
  onToggleLive,
  onOpen,
  onDelete,
}: {
  group: MenuGroup
  itemCount: number
  categoryCount: number
  onToggleLive: (id: string, val: boolean) => void
  onOpen: (id: string) => void
  onDelete: (id: string) => void
}) {
  return (
    <div
      className="grid items-center py-[12px] border-b border-[var(--color-border-subtle)] last:border-b-0 hover:bg-[var(--color-page-bg)] transition-colors"
      style={{ gridTemplateColumns: '300px 200px 230px 130px 100px' }}
    >
      {/* Menu group name + thumbnail */}
      <div
        className="flex items-center gap-[8px] min-w-0 cursor-pointer"
        onClick={() => onOpen(group.id)}
      >
        <GroupThumb color={group.color} />
        <div className="flex flex-col gap-[2px] min-w-0">
          <span className="text-[15px] text-[var(--color-text-primary)] truncate leading-[20px] tracking-[-0.06px]">
            {group.name}
          </span>
          <span className="text-[13px] text-[var(--color-text-muted)] truncate leading-[18px]">
            {categoryCount} {categoryCount === 1 ? 'category' : 'categories'} · {itemCount} {itemCount === 1 ? 'dish' : 'dishes'}
          </span>
        </div>
      </div>

      {/* Categories */}
      <span className="text-[14px] text-[var(--color-text-primary)] leading-[20px]">
        {categoryCount} categories · {itemCount} dishes
      </span>

      {/* When it shows */}
      <span className="text-[14px] text-[var(--color-text-primary)] leading-[20px]">
        {scheduleLabel(group.schedule)}
      </span>

      {/* Live toggle */}
      <div onClick={(e) => e.stopPropagation()}>
        <Switch
          checked={group.live}
          onCheckedChange={(v) => onToggleLive(group.id, v)}
        />
      </div>

      {/* Open link + ⋮ */}
      <div className="flex items-center gap-[8px] justify-end" onClick={(e) => e.stopPropagation()}>
        <button
          type="button"
          onClick={() => onOpen(group.id)}
          className="text-[14px] font-medium text-[var(--color-brand-primary)] hover:underline leading-[20px]"
        >
          Open
        </button>
        <GroupRowMenu
          onOpen={() => onOpen(group.id)}
          onDelete={() => onDelete(group.id)}
        />
      </div>
    </div>
  )
}

function EmptyState({ onAdd }: { onAdd: () => void }) {
  return (
    <div
      className="flex flex-col items-center justify-center gap-[16px] px-[48px] py-[72px] rounded-[20px] bg-[var(--color-panel-bg)]"
      style={{ border: '1px dashed #E1E0DC' }}
    >
      <div className="w-[72px] h-[72px] flex items-center justify-center rounded-[20px] bg-[#DCE6FB]">
        <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="var(--color-brand-primary)" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
          <path d="M9 3c0 1-.8 1-.8 2s.8 1 .8 2" />
          <path d="M12 3c0 1-.8 1-.8 2s.8 1 .8 2" />
          <path d="M15 3c0 1-.8 1-.8 2s.8 1 .8 2" />
          <path d="M4 11h16v1a8 8 0 01-16 0v-1z" />
          <path d="M8 20h8" />
        </svg>
      </div>
      <h3 className="text-[24px] font-semibold text-[var(--color-text-primary)] leading-[30px]">
        You don't have a menu yet
      </h3>
      <p className="text-[15px] text-[var(--color-text-muted)] max-w-[480px] leading-[22px] text-center">
        Create your first menu, like Lunch, Dinner or Drinks. Then add dishes by typing them in.
      </p>
      <div className="flex items-center gap-[12px] mt-[0px]">
        <button
          type="button"
          onClick={onAdd}
          className="flex items-center gap-[8px] px-[18px] py-[11px] rounded-pill bg-[var(--color-brand-primary)] text-[14px] font-medium text-white hover:opacity-90 transition-opacity"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z" /><polyline points="14 2 14 8 20 8" /><line x1="12" y1="11" x2="12" y2="17" /><line x1="9" y1="14" x2="15" y2="14" />
          </svg>
          Add menu
        </button>
      </div>
    </div>
  )
}

/**
 * @figma-screen Owner · Menus (all menu groups)
 * @figma-node   2171:13940
 * @figma-url    https://www.figma.com/design/dsroCp3uKgv0ksHAbiB2en/Servd?node-id=2171-13940
 * @figma-verified 2026-12-18
 * @route /owner/menu
 * @figma-note List of menu groups (categories/dishes counts, when-shown, Live toggle, Add menu).
 *   Empty state 2187:14378. The OLD global Items view (186:8157) + global Categories/Add-ons
 *   (193:46316/193:46934) are superseded by per-group tabs (NOTE-13) and those code screens are being
 *   removed. Figma page "Business owner" → section "Menu groups" (2197:14588).
 */
export function OwnerMenuScreen() {
  const navigate = useNavigate()
  const { toast } = useToast()
  const [groups, setGroups] = useState<MenuGroup[]>([])
  const [itemsByGroup, setItemsByGroup] = useState<Record<string, MenuItemView[]>>({})
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')

  async function loadAll() {
    setLoading(true)
    try {
      const res = await apiClient.get<MenuGroup[]>(EP.OWNER_MENU_GROUPS)
      const list = res ?? []
      setGroups(list)
      const entries = await Promise.all(
        list.map(async (g) => {
          try {
            const items = await apiClient.get<MenuItemView[]>(EP.OWNER_MENU_GROUP_ITEMS(g.id))
            return [g.id, items ?? []] as const
          } catch {
            return [g.id, []] as const
          }
        }),
      )
      setItemsByGroup(Object.fromEntries(entries))
    } catch (err) {
      toast(err instanceof ApiError ? resolveError(err).message : 'Could not load menus.', 'error')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void loadAll()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  async function handleToggleLive(id: string, val: boolean) {
    const group = groups.find((g) => g.id === id)
    if (!group) return
    const prev = group.live
    setGroups((p) => p.map((g) => (g.id === id ? { ...g, live: val } : g)))
    try {
      const updated = await apiClient.patch<MenuGroup>(EP.OWNER_MENU_GROUP(id), groupToInput({ ...group, live: val }))
      if (updated) setGroups((p) => p.map((g) => (g.id === id ? updated : g)))
    } catch (err) {
      setGroups((p) => p.map((g) => (g.id === id ? { ...g, live: prev } : g)))
      toast(err instanceof ApiError ? resolveError(err).message : 'Could not update the menu.', 'error')
    }
  }

  async function handleDelete(id: string) {
    const group = groups.find((g) => g.id === id)
    try {
      await apiClient.delete(EP.OWNER_MENU_GROUP(id))
      setGroups((p) => p.filter((g) => g.id !== id))
      toast(group ? `${group.name} deleted` : 'Menu deleted', 'info')
    } catch (err) {
      toast(err instanceof ApiError ? resolveError(err).message : 'Could not delete the menu.', 'error')
    }
  }

  function handleOpen(id: string) {
    navigate(ROUTES.OWNER.MENU_GROUP.absPath.replace(':groupId', id))
  }

  function handleAdd() {
    navigate(ROUTES.OWNER.MENU_ADD.absPath)
  }

  const filtered = groups.filter(
    (g) => !search || g.name.toLowerCase().includes(search.toLowerCase()),
  )

  const hasGroups = groups.length > 0

  return (
    <OwnerShell pageTitle="Menus">
      <div className="max-w-[1200px] mx-auto px-[96px] pt-[48px] pb-[24px] flex flex-col gap-[28px]">
        {/* Header */}
        <div className="flex items-center justify-between">
          <h1 className="text-[44px] font-medium text-[var(--color-text-primary)] tracking-[-1.1px] leading-[52px]">
            Menus
          </h1>
          <button
            type="button"
            onClick={handleAdd}
            className="flex items-center gap-[6px] px-[16px] py-[10px] rounded-pill bg-[var(--color-brand-primary)] text-[14px] font-medium text-white hover:opacity-90 transition-opacity shrink-0"
          >
            + Add menu
          </button>
        </div>

        {/* Content */}
        {loading ? (
          <p className="text-[14px] text-[var(--color-text-muted)]">Loading menus…</p>
        ) : !hasGroups ? (
          <EmptyState onAdd={handleAdd} />
        ) : (
          <>
            {/* Description */}
            <p className="text-[14px] text-[var(--color-text-muted)] leading-[20px]">
              Each menu group holds its own dishes and categories. Open one to see everything in it.
            </p>

            {/* Search bar */}
            <div className="flex items-center gap-[24px]">
              <div className="flex-1 flex items-center gap-[10px] px-[14px] py-[9px] rounded-pill border border-[var(--color-border-subtle)]">
                <Search size={15} className="text-[var(--color-text-muted)] shrink-0" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search menu groups"
                  className="flex-1 text-[14px] text-[var(--color-text-primary)] placeholder-[var(--color-text-muted)] outline-none bg-transparent leading-[20px]"
                />
              </div>
            </div>

            {/* Table — flat list, no card wrapper */}
            <div>
              {/* Table header */}
              <div
                className="grid py-[14px] border-b border-[var(--color-border-subtle)]"
                style={{ gridTemplateColumns: '300px 200px 230px 130px 100px' }}
              >
                {['Menu group', 'Categories', 'When it shows', 'Live', ''].map((h) => (
                  <span key={h} className="text-[14px] text-[var(--color-text-muted)] leading-[20px]">
                    {h}
                  </span>
                ))}
              </div>

              {/* Rows */}
              {filtered.map((group) => {
                const items = itemsByGroup[group.id] ?? []
                const categoryCount = new Set(items.map((i) => i.categoryId)).size
                return (
                  <GroupRow
                    key={group.id}
                    group={group}
                    itemCount={items.length}
                    categoryCount={categoryCount}
                    onToggleLive={handleToggleLive}
                    onOpen={handleOpen}
                    onDelete={handleDelete}
                  />
                )
              })}
            </div>
          </>
        )}
      </div>
    </OwnerShell>
  )
}
