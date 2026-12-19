import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Repeat, Show } from 'meemaw'
import { Plus, Search, SlidersHorizontal, Download, QrCode, MoreVertical, Copy, ExternalLink, PenLine, Users, VolumeX, Trash2, FileText, UserAdd } from '@icons'
import { OwnerShell } from '../layout/owner-shell'
import { cn } from '@shared/utils/cn'
import { apiClient } from '@shared/services/api-client'
import { EP } from '@shared/constants/endpoints'
import { ApiError } from '@shared/types/api-error'
import { resolveError } from '@shared/api/codes'
import { useAuth } from '@shared/context/auth-context'
import { useToast } from '@shared/context/toast-context'
import { NewTableDrawer } from '../components/new-table-drawer'
import { ViewQrDrawer } from '../components/view-qr-drawer'
import { ChangeMenuGroupsDialog } from '../components/change-menu-groups-dialog'
import type { OwnerArea, OwnerTable } from '../types/tables'

const STATUS_STYLES: Record<string, { dot: string; bg: string; fg: string; label: string }> = {
  active: { dot: 'bg-[var(--color-positive-fg)]', bg: 'bg-[var(--color-positive-bg)]', fg: 'text-[var(--color-positive-fg)]', label: 'Active' },
  paused: { dot: 'bg-[var(--color-negative-fg)]', bg: 'bg-[var(--color-negative-bg)]', fg: 'text-[var(--color-negative-fg)]', label: 'Paused' },
}

function StatusPill({ status }: { status: string }) {
  const s = STATUS_STYLES[status] ?? STATUS_STYLES.active
  return (
    <span className={cn('inline-flex items-center gap-[6px] rounded-pill px-2 py-[3px]', s.bg)}>
      <span className={cn('size-[6px] rounded-full', s.dot)} aria-hidden="true" />
      <span className={cn('text-[13px] leading-[18px]', s.fg)}>{s.label}</span>
    </span>
  )
}

function MiniQr() {
  return (
    <div className="flex size-[34px] shrink-0 items-center justify-center rounded-[6px] border border-[var(--color-border-subtle)] bg-[var(--color-panel-bg)] p-1">
      <QrCode size={18} className="text-[var(--color-text-primary)]" aria-hidden="true" />
    </div>
  )
}

interface RowMenuAction {
  icon: React.ReactNode
  label: string
  onSelect: () => void
  danger?: boolean
}

function RowMenu({
  anchorRef,
  onClose,
  groupA,
  groupB,
  danger,
}: {
  anchorRef: React.RefObject<HTMLButtonElement | null>
  onClose: () => void
  groupA: RowMenuAction[]
  groupB: RowMenuAction[]
  danger: RowMenuAction
}) {
  const ref = useRef<HTMLDivElement>(null)
  const [pos, setPos] = useState<{ top: number; right: number } | null>(null)

  useEffect(() => {
    function place() {
      const rect = anchorRef.current?.getBoundingClientRect()
      if (!rect) return
      setPos({ top: rect.bottom + 4, right: window.innerWidth - rect.right })
    }
    place()
    window.addEventListener('scroll', place, true)
    window.addEventListener('resize', place)
    return () => {
      window.removeEventListener('scroll', place, true)
      window.removeEventListener('resize', place)
    }
  }, [anchorRef])

  useEffect(() => {
    function onClick(e: MouseEvent) {
      const target = e.target as Node
      if (ref.current && !ref.current.contains(target) && !anchorRef.current?.contains(target)) onClose()
    }
    document.addEventListener('mousedown', onClick)
    return () => document.removeEventListener('mousedown', onClick)
  }, [onClose, anchorRef])

  if (!pos) return null

  function run(action: () => void) {
    action()
    onClose()
  }

  return createPortal(
    <div
      ref={ref}
      role="menu"
      style={{ top: pos.top, right: pos.right }}
      className="fixed z-[100] flex w-[232px] flex-col gap-[2px] overflow-clip rounded-[12px] border border-[var(--color-border-subtle)] bg-[var(--color-panel-bg)] p-[6px] shadow-[0px_8px_24px_0px_#0000001f]"
    >
      {groupA.map((item) => (
        <button
          key={item.label}
          type="button"
          role="menuitem"
          onClick={() => run(item.onSelect)}
          className="flex w-full items-center gap-[10px] rounded-[8px] px-[10px] py-[8px] text-left text-[14px] text-[var(--color-text-primary)] transition-colors hover:bg-[var(--color-page-bg)]"
        >
          <span className="shrink-0 text-[var(--color-text-muted)]">{item.icon}</span>
          {item.label}
        </button>
      ))}
      <div className="w-full py-1" role="separator">
        <div className="h-px w-full bg-[var(--color-border-subtle)]" />
      </div>
      {groupB.map((item) => (
        <button
          key={item.label}
          type="button"
          role="menuitem"
          onClick={() => run(item.onSelect)}
          className="flex w-full items-center gap-[10px] rounded-[8px] px-[10px] py-[8px] text-left text-[14px] text-[var(--color-text-primary)] transition-colors hover:bg-[var(--color-page-bg)]"
        >
          <span className="shrink-0 text-[var(--color-text-muted)]">{item.icon}</span>
          {item.label}
        </button>
      ))}
      <div className="w-full py-1" role="separator">
        <div className="h-px w-full bg-[var(--color-border-subtle)]" />
      </div>
      <button
        type="button"
        role="menuitem"
        onClick={() => run(danger.onSelect)}
        className="flex w-full items-center gap-[10px] rounded-[8px] px-[10px] py-[8px] text-left text-[14px] text-[var(--color-negative-fg)] transition-colors hover:bg-[var(--color-negative-bg)]"
      >
        {danger.icon}
        {danger.label}
      </button>
    </div>,
    document.body,
  )
}

function useRowActions(
  table: OwnerTable,
  areaName: string,
  onOpenQr: () => void,
  onTogglePause: () => void,
  onDelete: () => void,
  onChangeMenuGroups: () => void,
  onOpenTable: () => void,
) {
  const [copied, setCopied] = useState(false)

  function copyLink() {
    navigator.clipboard?.writeText(table.qrUrl ?? '')
    setCopied(true)
    setTimeout(() => setCopied(false), 1500)
  }

  const groupA: RowMenuAction[] = [
    { icon: <UserAdd size={16} />, label: 'Open for walk-in guests', onSelect: onOpenTable },
    { icon: <QrCode size={16} />, label: 'View QR code', onSelect: onOpenQr },
    { icon: <Copy size={16} />, label: copied ? 'Link copied!' : 'Copy table link', onSelect: copyLink },
    { icon: <Download size={16} />, label: 'Download QR code', onSelect: onOpenQr },
    { icon: <FileText size={16} />, label: 'Print QR code', onSelect: onOpenQr },
  ]
  const groupB: RowMenuAction[] = [
    { icon: <PenLine size={16} />, label: 'Edit table', onSelect: onOpenQr },
    { icon: <ExternalLink size={16} />, label: 'Change menu groups', onSelect: onChangeMenuGroups },
    { icon: <Users size={16} />, label: 'Move to another area', onSelect: onOpenQr },
    { icon: <VolumeX size={16} />, label: table.status === 'paused' ? 'Resume ordering' : 'Pause ordering', onSelect: onTogglePause },
  ]
  const danger: RowMenuAction = { icon: <Trash2 size={16} />, label: 'Delete table', onSelect: onDelete }

  void areaName
  return { groupA, groupB, danger }
}

function TableRow({
  table,
  areaName,
  onOpenQr,
  onTogglePause,
  onDelete,
  onChangeMenuGroups,
  onOpenTable,
}: {
  table: OwnerTable
  areaName: string
  onOpenQr: () => void
  onTogglePause: () => void
  onDelete: () => void
  onChangeMenuGroups: () => void
  onOpenTable: () => void
}) {
  const [menuOpen, setMenuOpen] = useState(false)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const { groupA, groupB, danger } = useRowActions(table, areaName, onOpenQr, onTogglePause, onDelete, onChangeMenuGroups, onOpenTable)

  return (
    <div className="grid grid-cols-[250px_140px_80px_130px_86px] items-center gap-0 border-b border-[var(--color-border-subtle)] px-6 py-3 last:border-b-0 xl:grid-cols-[210px_140px_80px_260px_130px_90px_86px]">
      <div className="flex items-center gap-[10px] pr-3">
        <div className="flex size-9 shrink-0 items-center justify-center rounded-[8px] bg-[var(--color-badge-bg)]">
          <span className="text-[14px] font-semibold text-[var(--color-brand-primary)]">{table.label}</span>
        </div>
        <div className="min-w-0">
          <p className="truncate text-[15px] text-[var(--color-text-primary)]">{table.label}</p>
        </div>
      </div>
      <p className="text-[14px] text-[var(--color-text-primary)]">{areaName}</p>
      <p className="text-[14px] text-[var(--color-text-primary)]">{table.seats}</p>
      <div className="hidden items-center gap-[10px] pr-3 xl:flex">
        <MiniQr />
        <p className="truncate text-[14px] text-[var(--color-text-primary)]">{table.qrUrl ?? '—'}</p>
      </div>
      <div>
        <StatusPill status={table.status} />
      </div>
      <p className="hidden text-[14px] text-[var(--color-text-primary)] xl:block">{table.scansToday ?? '—'}</p>
      <div className="relative flex items-center justify-end gap-[6px]">
        <button type="button" onClick={onOpenQr} className="text-[14px] font-medium text-[var(--color-brand-primary)] hover:underline">
          View QR
        </button>
        <button
          ref={triggerRef}
          type="button"
          aria-label="Table actions"
          onClick={() => setMenuOpen((v) => !v)}
          className="flex size-6 items-center justify-center rounded-[6px] text-[var(--color-text-muted)] transition-colors hover:bg-[var(--color-page-bg)]"
        >
          <MoreVertical size={16} />
        </button>
        <Show when={menuOpen}>
          <RowMenu anchorRef={triggerRef} onClose={() => setMenuOpen(false)} groupA={groupA} groupB={groupB} danger={danger} />
        </Show>
      </div>
    </div>
  )
}

function MobileTableCard({
  table,
  areaName,
  onOpenQr,
  onTogglePause,
  onDelete,
  onChangeMenuGroups,
  onOpenTable,
}: {
  table: OwnerTable
  areaName: string
  onOpenQr: () => void
  onTogglePause: () => void
  onDelete: () => void
  onChangeMenuGroups: () => void
  onOpenTable: () => void
}) {
  const [menuOpen, setMenuOpen] = useState(false)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const { groupA, groupB, danger } = useRowActions(table, areaName, onOpenQr, onTogglePause, onDelete, onChangeMenuGroups, onOpenTable)

  return (
    <div className="flex flex-col gap-3 border-b border-[var(--color-border-subtle)] px-4 py-4 last:border-b-0">
      <div className="flex items-start gap-[10px]">
        <div className="flex size-9 shrink-0 items-center justify-center rounded-[8px] bg-[var(--color-badge-bg)]">
          <span className="text-[14px] font-semibold text-[var(--color-brand-primary)]">{table.label}</span>
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[15px] text-[var(--color-text-primary)]">{table.label}</p>
          <p className="truncate text-[13px] text-[var(--color-text-muted)]">
            {areaName} · {table.seats} seats
          </p>
        </div>
        <StatusPill status={table.status} />
      </div>
      <div className="flex items-center gap-[10px]">
        <MiniQr />
        <p className="min-w-0 flex-1 truncate text-[13px] text-[var(--color-text-muted)]">{table.qrUrl ?? '—'}</p>
        <div className="relative flex items-center gap-[6px]">
          <button type="button" onClick={onOpenQr} className="text-[13px] font-medium text-[var(--color-brand-primary)]">
            View QR
          </button>
          <button
            ref={triggerRef}
            type="button"
            aria-label="Table actions"
            onClick={() => setMenuOpen((v) => !v)}
            className="flex size-6 items-center justify-center rounded-[6px] text-[var(--color-text-muted)] hover:bg-[var(--color-page-bg)]"
          >
            <MoreVertical size={16} />
          </button>
          <Show when={menuOpen}>
            <RowMenu anchorRef={triggerRef} onClose={() => setMenuOpen(false)} groupA={groupA} groupB={groupB} danger={danger} />
          </Show>
        </div>
      </div>
    </div>
  )
}

/**
 * @figma-screen Owner · Tables & QR (all)
 * @figma-node   198:48838
 * @figma-url    https://www.figma.com/design/dsroCp3uKgv0ksHAbiB2en/Servd?node-id=198-48838
 * @figma-mobile 2056:8044
 * @figma-tablet 2056:8197
 * @figma-verified 2026-12-18
 * @route /owner/tables
 * @figma-note Tables list + QR. New-table is a 3-step drawer: details 2164:13556, ordering 2164:14005,
 *   QR 2164:14483, created 2164:14984; QR-code view 198:49816. Diverges: thinner real API shape
 *   (NOTE-09); row-action labels Edit/Change-menu-groups/Move all currently open the QR drawer — a
 *   pre-existing UI gap flagged, not fixed (NOTE-31). Figma section "Tables & QR" (198:48837). A hotel
 *   "Rooms & QR" variant (2316:19836) is designed, not built.
 */
export function OwnerTablesScreen() {
  const { user } = useAuth()
  const { toast } = useToast()
  const branchId = user?.homeBranchId ?? ''

  const [search, setSearch] = useState('')
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [tables, setTables] = useState<OwnerTable[]>([])
  const [areas, setAreas] = useState<OwnerArea[]>([])
  const [loading, setLoading] = useState(true)
  const [viewQrTableId, setViewQrTableId] = useState<string | null>(null)
  const [menuGroupsTableId, setMenuGroupsTableId] = useState<string | null>(null)

  async function loadAll() {
    if (!branchId) return
    setLoading(true)
    try {
      const [tablesRes, areasRes] = await Promise.all([
        apiClient.get<OwnerTable[]>(EP.OWNER_TABLES),
        apiClient.get<OwnerArea[]>(EP.OWNER_BUSINESS_BRANCH_AREAS(branchId)),
      ])
      setTables(tablesRes ?? [])
      setAreas(areasRes ?? [])
    } catch (err) {
      toast(err instanceof ApiError ? resolveError(err).message : 'Could not load tables.', 'error')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void loadAll()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [branchId])

  function areaNameFor(areaId: string | null) {
    if (!areaId) return '—'
    return areas.find((a) => a.id === areaId)?.name ?? '—'
  }

  const areasWithCounts = areas.map((a) => ({ ...a, tableCount: tables.filter((t) => t.areaId === a.id).length }))

  async function togglePause(id: string) {
    const table = tables.find((t) => t.id === id)
    if (!table) return
    const endpoint = table.status === 'paused' ? EP.OWNER_TABLE_RESUME(id) : EP.OWNER_TABLE_PAUSE(id)
    try {
      await apiClient.post(endpoint, {})
      setTables((prev) => prev.map((t) => (t.id === id ? { ...t, status: t.status === 'paused' ? 'active' : 'paused' } : t)))
    } catch (err) {
      toast(err instanceof ApiError ? resolveError(err).message : 'Could not update the table.', 'error')
    }
  }

  async function deleteTable(id: string) {
    try {
      await apiClient.delete(EP.OWNER_TABLE(id))
      setTables((prev) => prev.filter((t) => t.id !== id))
    } catch (err) {
      toast(err instanceof ApiError ? resolveError(err).message : 'Could not delete the table.', 'error')
    }
  }

  // Opens a table session for a walk-in who was seated without scanning the QR — the only way
  // anyone (owner included) can start one today; see product-gap.md Blocker 6. Idempotent on the
  // backend (reuses an already-open session for the table), so it's always safe to offer.
  async function openTable(id: string) {
    if (!branchId) return
    try {
      await apiClient.post(EP.STAFF_BRANCH_SESSIONS(branchId), { tableId: id })
      toast('Table opened — it will show up on the waiter floor.', 'success')
    } catch (err) {
      toast(err instanceof ApiError ? resolveError(err).message : 'Could not open the table.', 'error')
    }
  }

  async function addArea(name: string): Promise<OwnerArea | null> {
    if (!branchId) return null
    try {
      const res = await apiClient.post<OwnerArea>(EP.OWNER_BUSINESS_AREAS, { branchId, name })
      if (res) setAreas((prev) => [...prev, res])
      return res ?? null
    } catch (err) {
      toast(err instanceof ApiError ? resolveError(err).message : 'Could not create the area.', 'error')
      return null
    }
  }

  const filteredTables = tables.filter((t) => {
    const q = search.trim().toLowerCase()
    if (!q) return true
    return t.label.toLowerCase().includes(q) || areaNameFor(t.areaId).toLowerCase().includes(q)
  })

  const viewQrTable = tables.find((t) => t.id === viewQrTableId) ?? null
  const menuGroupsTable = tables.find((t) => t.id === menuGroupsTableId) ?? null

  return (
    <OwnerShell pageTitle="Tables & QR">
      <div className="flex h-full flex-col">
        <div className="flex-1 overflow-y-auto px-6 py-6 sm:px-8 sm:py-8 lg:px-[96px] lg:py-[48px]">
          {/* Page header */}
          <div className="flex items-start justify-between gap-4">
            <h1 className="text-[32px] leading-[1.1] font-semibold tracking-tight text-[var(--color-text-primary)]">
              Tables &amp; QR
            </h1>
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="flex h-10 shrink-0 items-center gap-2 rounded-pill bg-[var(--color-brand-primary)] px-4 text-[14px] font-medium text-white transition-colors hover:bg-[var(--color-brand-primary-hover)]"
            >
              <Plus size={16} />
              New table
            </button>
          </div>
          <p className="mt-2 max-w-[560px] text-[14px] leading-5 text-[var(--color-text-muted)]">
            Every table gets its own QR code. Guests scan it to order and pay from their seat.
          </p>

          {/* Tabs and tools */}
          <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--color-text-muted)]" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                type="text"
                placeholder="Search tables or areas"
                className="h-10 w-full rounded-input border border-[var(--color-border-subtle)] bg-[var(--color-panel-bg)] pl-9 pr-3 text-[14px] text-[var(--color-text-primary)] outline-none placeholder:text-[var(--color-text-muted)] focus:border-[var(--color-border-focus)] focus:ring-1 focus:ring-[var(--color-border-focus)]"
              />
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                className="flex h-9 items-center gap-[6px] rounded-[8px] border border-[var(--color-border-subtle)] px-3 text-[14px] text-[var(--color-text-primary)] transition-colors hover:bg-[var(--color-page-bg)]"
              >
                <SlidersHorizontal size={14} />
                Filter view
              </button>
              <button
                type="button"
                className="flex h-9 items-center gap-[6px] rounded-[8px] border border-[var(--color-border-subtle)] px-3 text-[14px] text-[var(--color-text-primary)] transition-colors hover:bg-[var(--color-page-bg)]"
              >
                <Download size={14} />
                Download all QR codes
              </button>
            </div>
          </div>

          <Show when={loading}>
            <p className="mt-6 text-[14px] text-[var(--color-text-muted)]">Loading tables…</p>
          </Show>

          <Show when={!loading}>
            {/* Table — desktop/tablet */}
            <div className="mt-6 hidden overflow-hidden rounded-[12px] border border-[var(--color-border-subtle)] md:block">
              <div className="grid grid-cols-[250px_140px_80px_130px_86px] gap-0 border-b border-[var(--color-border-subtle)] px-6 py-[14px] xl:grid-cols-[210px_140px_80px_260px_130px_90px_86px]">
                <span className="text-[13px] font-medium text-[var(--color-text-muted)]">Table</span>
                <span className="text-[13px] font-medium text-[var(--color-text-muted)]">Area</span>
                <span className="text-[13px] font-medium text-[var(--color-text-muted)]">Seats</span>
                <span className="hidden text-[13px] font-medium text-[var(--color-text-muted)] xl:block">QR code</span>
                <span className="text-[13px] font-medium text-[var(--color-text-muted)]">Status</span>
                <span className="hidden text-[13px] font-medium text-[var(--color-text-muted)] xl:block">Scans today</span>
                <span />
              </div>
              <Repeat each={filteredTables}>
                {(table) => (
                  <TableRow
                    key={table.id}
                    table={table}
                    areaName={areaNameFor(table.areaId)}
                    onOpenQr={() => setViewQrTableId(table.id)}
                    onTogglePause={() => togglePause(table.id)}
                    onDelete={() => deleteTable(table.id)}
                    onChangeMenuGroups={() => setMenuGroupsTableId(table.id)}
                    onOpenTable={() => openTable(table.id)}
                  />
                )}
              </Repeat>
              <Show when={filteredTables.length === 0}>
                <p className="px-6 py-8 text-center text-[14px] text-[var(--color-text-muted)]">
                  No tables yet. Add your first table to generate a QR code.
                </p>
              </Show>
            </div>

            {/* Table — mobile */}
            <div className="mt-6 overflow-hidden rounded-[12px] border border-[var(--color-border-subtle)] md:hidden">
              <Repeat each={filteredTables}>
                {(table) => (
                  <MobileTableCard
                    key={table.id}
                    table={table}
                    areaName={areaNameFor(table.areaId)}
                    onOpenQr={() => setViewQrTableId(table.id)}
                    onTogglePause={() => togglePause(table.id)}
                    onDelete={() => deleteTable(table.id)}
                    onChangeMenuGroups={() => setMenuGroupsTableId(table.id)}
                    onOpenTable={() => openTable(table.id)}
                  />
                )}
              </Repeat>
              <Show when={filteredTables.length === 0}>
                <p className="px-4 py-8 text-center text-[14px] text-[var(--color-text-muted)]">
                  No tables yet. Add your first table to generate a QR code.
                </p>
              </Show>
            </div>
          </Show>

          <p className="mt-4 text-[13px] leading-[18px] text-[var(--color-text-muted)]">
            Paused tables keep their QR code. Guests who scan it are asked to call a waiter instead of ordering.
          </p>
        </div>
      </div>

      <Show when={drawerOpen}>
        <NewTableDrawer
          branchId={branchId}
          areas={areasWithCounts}
          onAddArea={addArea}
          onClose={() => setDrawerOpen(false)}
          onDone={(table) => {
            setTables((prev) => [...prev, table])
            setDrawerOpen(false)
          }}
        />
      </Show>

      <Show when={!!viewQrTable}>
        {viewQrTable && (
          <ViewQrDrawer
            table={viewQrTable}
            areaName={areaNameFor(viewQrTable.areaId)}
            onClose={() => setViewQrTableId(null)}
            onTogglePause={() => togglePause(viewQrTable.id)}
          />
        )}
      </Show>

      <Show when={!!menuGroupsTable}>
        {menuGroupsTable && (
          <ChangeMenuGroupsDialog
            table={menuGroupsTable}
            onClose={() => setMenuGroupsTableId(null)}
            onSaved={(menuGroupIds) =>
              setTables((prev) => prev.map((t) => (t.id === menuGroupsTable.id ? { ...t, menuGroupIds } : t)))
            }
          />
        )}
      </Show>
    </OwnerShell>
  )
}
