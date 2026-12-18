import { useEffect, useState } from 'react'
import { Repeat } from 'meemaw'
import { X, Check } from '@icons'
import { cn } from '@shared/utils/cn'
import { apiClient } from '@shared/services/api-client'
import { EP } from '@shared/constants/endpoints'
import { ApiError } from '@shared/types/api-error'
import { resolveError } from '@shared/api/codes'
import { useToast } from '@shared/context/toast-context'
import type { OwnerTable } from '../types/tables'
import type { MenuGroup } from '../types/menu'

interface ChangeMenuGroupsDialogProps {
  table: OwnerTable
  onClose: () => void
  onSaved: (menuGroupIds: string[]) => void
}

/** FLAG-13: lets the owner change which menu groups a table shows, backed by the real
 * `PATCH /owner/tables/:id/menu-groups`. Reads the table's current selection via
 * `GET /owner/tables/:id` (the list view omits `menuGroupIds` to avoid an N+1). */
export function ChangeMenuGroupsDialog({ table, onClose, onSaved }: Readonly<ChangeMenuGroupsDialogProps>) {
  const { toast } = useToast()
  const [menuGroups, setMenuGroups] = useState<MenuGroup[]>([])
  const [selected, setSelected] = useState<string[]>(table.menuGroupIds ?? [])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    let cancelled = false
    async function load() {
      setLoading(true)
      try {
        const [groupsRes, tableRes] = await Promise.all([
          apiClient.get<MenuGroup[]>(EP.OWNER_MENU_GROUPS),
          apiClient.get<OwnerTable>(EP.OWNER_TABLE(table.id)),
        ])
        if (cancelled) return
        setMenuGroups(groupsRes ?? [])
        setSelected(tableRes?.menuGroupIds ?? [])
      } catch (err) {
        if (!cancelled) toast(err instanceof ApiError ? resolveError(err).message : 'Could not load menu groups.', 'error')
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    void load()
    return () => {
      cancelled = true
    }
  }, [table.id, toast])

  async function save() {
    setSaving(true)
    try {
      await apiClient.patch(EP.OWNER_TABLE_MENU_GROUPS(table.id), { menuGroupIds: selected })
      onSaved(selected)
      toast('Menu groups updated', 'success')
      onClose()
    } catch (err) {
      toast(err instanceof ApiError ? resolveError(err).message : 'Could not update menu groups.', 'error')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center" role="dialog" aria-modal="true" aria-label={`Change menu groups for ${table.label}`}>
      <div className="absolute inset-0 bg-[var(--color-overlay)]" onClick={onClose} aria-hidden="true" />
      <div className="relative z-10 flex w-full max-w-[420px] flex-col gap-4 rounded-[16px] bg-[var(--color-panel-bg)] p-5 shadow-[0px_16px_32px_0px_#0000002e] max-sm:mx-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-[16px] font-semibold text-[var(--color-text-primary)]">Menu groups</p>
            <p className="text-[13px] text-[var(--color-text-muted)]">{table.label}</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className="flex size-7 shrink-0 items-center justify-center rounded-[6px] text-[var(--color-text-muted)] hover:bg-[var(--color-page-bg)]">
            <X size={16} />
          </button>
        </div>

        {loading ? (
          <p className="py-6 text-center text-[13px] text-[var(--color-text-muted)]">Loading…</p>
        ) : menuGroups.length === 0 ? (
          <p className="rounded-[12px] border border-dashed border-[var(--color-border-subtle)] px-[14px] py-[10px] text-[13px] text-[var(--color-text-muted)]">
            You haven't created any menus yet — this table will show your full menu to guests until
            you add one.
          </p>
        ) : (
          <>
            <p className="text-[13px] text-[var(--color-text-muted)]">Leave all unchecked to show the full menu.</p>
            <div className="flex max-h-[320px] flex-col gap-1 overflow-y-auto rounded-[12px] border border-[var(--color-border-subtle)] p-1">
              <Repeat each={menuGroups}>
                {(g) => {
                  const isSelected = selected.includes(g.id)
                  return (
                    <button
                      key={g.id}
                      type="button"
                      role="checkbox"
                      aria-checked={isSelected}
                      onClick={() => setSelected((prev) => (isSelected ? prev.filter((id) => id !== g.id) : [...prev, g.id]))}
                      className={cn(
                        'flex w-full items-center gap-[10px] rounded-[8px] px-[10px] py-2 text-left transition-colors',
                        isSelected ? 'bg-[var(--color-kbd-bg)]' : 'hover:bg-[var(--color-page-bg)]',
                      )}
                    >
                      <span className={cn('flex-1 text-[14px]', isSelected ? 'font-semibold' : 'font-medium', 'text-[var(--color-text-primary)]')}>
                        {g.name}
                      </span>
                      {isSelected && <Check size={16} className="text-[var(--color-brand-primary)]" />}
                    </button>
                  )
                }}
              </Repeat>
            </div>
          </>
        )}

        <div className="flex justify-end gap-2 pt-1">
          <button type="button" onClick={onClose} className="rounded-full px-4 py-2 text-[14px] font-medium text-[var(--color-text-primary)] hover:bg-[var(--color-page-bg)]">
            Cancel
          </button>
          <button
            type="button"
            disabled={loading || saving}
            onClick={save}
            className="rounded-full bg-[var(--color-brand-primary)] px-4 py-2 text-[14px] font-medium text-white disabled:opacity-50"
          >
            {saving ? 'Saving…' : 'Save'}
          </button>
        </div>
      </div>
    </div>
  )
}
