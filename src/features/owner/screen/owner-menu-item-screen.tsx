import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, Trash2, Plus } from '@icons'
import { OwnerShell } from '../layout/owner-shell'
import { useToast } from '@shared/context/toast-context'
import { ROUTES } from '@shared/constants/routes'
import menuMock from '../mocks/menu.json'

type ItemStatus = 'available' | 'sold_out' | 'hidden'

const STATUS_OPTIONS: { value: ItemStatus; label: string; desc: string }[] = [
  { value: 'available', label: 'Available',  desc: 'Visible to customers and can be ordered' },
  { value: 'sold_out',  label: 'Sold out',   desc: 'Visible but cannot be ordered right now' },
  { value: 'hidden',    label: 'Hidden',      desc: 'Not visible to customers at all' },
]

function StatusPill({ status }: { status: ItemStatus }) {
  const configs: Record<ItemStatus, { bg: string; fg: string; label: string }> = {
    available: { bg: '#d7f4e1', fg: '#157f3d', label: 'Available' },
    sold_out:  { bg: '#fde8e8', fg: '#c4282d', label: 'Sold out'  },
    hidden:    { bg: '#efefed', fg: '#6b6b6b', label: 'Hidden'    },
  }
  const c = configs[status]
  return (
    <span
      className="inline-flex items-center px-[10px] py-[4px] rounded-pill text-[12px] font-medium leading-4"
      style={{ backgroundColor: c.bg, color: c.fg }}
    >
      {c.label}
    </span>
  )
}

export function OwnerMenuItemScreen() {
  const { itemId } = useParams<{ itemId: string }>()
  const navigate = useNavigate()
  const { toast } = useToast()

  const original = menuMock.items.find((i) => i.id === itemId)

  const [name, setName] = useState(original?.name ?? '')
  const [price, setPrice] = useState(original ? String(original.price) : '')
  const [category, setCategory] = useState(original?.category ?? '')
  const [status, setStatus] = useState<ItemStatus>((original?.status as ItemStatus) ?? 'available')
  const [prepTime, setPrepTime] = useState(
    original?.prepTime ? original.prepTime.replace(' mins', '') : '',
  )
  const [description, setDescription] = useState('')

  if (!original) {
    return (
      <OwnerShell pageTitle="Item not found">
        <div className="flex flex-col items-center justify-center h-full gap-[12px]">
          <p className="text-[18px] font-medium text-[var(--color-text-muted)]">Item not found</p>
          <button
            type="button"
            onClick={() => navigate(ROUTES.OWNER.MENU.absPath)}
            className="px-[18px] py-[10px] rounded-pill bg-[var(--color-brand-primary)] text-[14px] font-medium text-white"
          >
            Back to menu
          </button>
        </div>
      </OwnerShell>
    )
  }

  function handleSave() {
    toast(`${name} updated`, 'success')
    navigate(ROUTES.OWNER.MENU.absPath)
  }

  function handleDelete() {
    toast(`${name} deleted`, 'info')
    navigate(ROUTES.OWNER.MENU.absPath)
  }

  return (
    <OwnerShell pageTitle={original.name}>
      <div className="max-w-[720px] mx-auto px-[32px] py-[40px] flex flex-col gap-[32px]">
        {/* Header */}
        <div className="flex items-center gap-[16px]">
          <button
            type="button"
            onClick={() => navigate(ROUTES.OWNER.MENU.absPath)}
            className="w-[36px] h-[36px] flex items-center justify-center rounded-[10px] border border-[var(--color-border-subtle)] text-[var(--color-text-muted)] hover:bg-[var(--color-page-bg)] transition-colors shrink-0"
          >
            <ArrowLeft size={18} />
          </button>
          <div className="flex-1 min-w-0">
            <h1 className="text-[22px] font-medium text-[var(--color-text-primary)] tracking-tight truncate">
              {original.name}
            </h1>
            <p className="text-[13px] text-[var(--color-text-muted)]">{original.category}</p>
          </div>
          <StatusPill status={status} />
        </div>

        {/* Image + basic details side-by-side */}
        <div className="flex gap-[24px]">
          {/* Image upload box */}
          <div className="shrink-0">
            <div className="w-[120px] h-[120px] rounded-[16px] border-2 border-dashed border-[var(--color-border-subtle)] flex flex-col items-center justify-center gap-[8px] text-[var(--color-text-disabled)] cursor-pointer hover:border-[var(--color-brand-primary)] hover:text-[var(--color-brand-primary)] transition-colors bg-[#f5f5f4]">
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                <rect x="3" y="3" width="18" height="18" rx="3" /><circle cx="8.5" cy="8.5" r="1.5" /><path d="M21 15l-5-5L5 21" />
              </svg>
              <span className="text-[11px] font-medium">Add photo</span>
            </div>
          </div>

          {/* Name + category */}
          <div className="flex-1 flex flex-col gap-[16px]">
            <div className="flex flex-col gap-[6px]">
              <label className="text-[13px] font-medium text-[var(--color-text-primary)]">
                Item name <span className="text-[var(--color-text-disabled)]">*</span>
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-[14px] py-[11px] rounded-[10px] border border-[var(--color-border-subtle)] bg-[var(--color-panel-bg)] text-[14px] text-[var(--color-text-primary)] outline-none focus:border-[var(--color-brand-primary)] transition-colors"
              />
            </div>
            <div className="flex flex-col gap-[6px]">
              <label className="text-[13px] font-medium text-[var(--color-text-primary)]">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-[14px] py-[11px] rounded-[10px] border border-[var(--color-border-subtle)] bg-[var(--color-panel-bg)] text-[14px] text-[var(--color-text-primary)] outline-none focus:border-[var(--color-brand-primary)] transition-colors"
              >
                {menuMock.categories.map((cat) => (
                  <option key={cat.id} value={cat.name}>{cat.name}</option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Description */}
        <div className="flex flex-col gap-[6px]">
          <label className="text-[13px] font-medium text-[var(--color-text-primary)]">
            Description <span className="text-[var(--color-text-muted)] font-normal">(optional)</span>
          </label>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={3}
            placeholder="Describe this dish…"
            className="w-full px-[14px] py-[12px] rounded-[10px] border border-[var(--color-border-subtle)] bg-[var(--color-panel-bg)] text-[14px] text-[var(--color-text-primary)] placeholder-[var(--color-text-disabled)] outline-none focus:border-[var(--color-brand-primary)] resize-none transition-colors"
          />
        </div>

        {/* Price + prep time */}
        <div className="grid grid-cols-2 gap-[16px]">
          <div className="flex flex-col gap-[6px]">
            <label className="text-[13px] font-medium text-[var(--color-text-primary)]">
              Price <span className="text-[var(--color-text-disabled)]">*</span>
            </label>
            <div className="flex items-center rounded-[10px] border border-[var(--color-border-subtle)] overflow-hidden focus-within:border-[var(--color-brand-primary)] transition-colors">
              <span className="px-[14px] py-[11px] text-[14px] text-[var(--color-text-muted)] bg-[var(--color-page-bg)] border-r border-[var(--color-border-subtle)] shrink-0">₦</span>
              <input
                type="text"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                placeholder="0.00"
                className="flex-1 px-[14px] py-[11px] bg-[var(--color-panel-bg)] text-[14px] text-[var(--color-text-primary)] placeholder-[var(--color-text-disabled)] outline-none"
              />
            </div>
          </div>
          <div className="flex flex-col gap-[6px]">
            <label className="text-[13px] font-medium text-[var(--color-text-primary)]">
              Prep time <span className="text-[var(--color-text-muted)] font-normal">(optional)</span>
            </label>
            <div className="flex items-center rounded-[10px] border border-[var(--color-border-subtle)] overflow-hidden focus-within:border-[var(--color-brand-primary)] transition-colors">
              <input
                type="text"
                value={prepTime}
                onChange={(e) => setPrepTime(e.target.value)}
                placeholder="0"
                className="flex-1 px-[14px] py-[11px] bg-[var(--color-panel-bg)] text-[14px] text-[var(--color-text-primary)] placeholder-[var(--color-text-disabled)] outline-none"
              />
              <span className="px-[14px] py-[11px] text-[14px] text-[var(--color-text-muted)] bg-[var(--color-page-bg)] border-l border-[var(--color-border-subtle)] shrink-0">mins</span>
            </div>
          </div>
        </div>

        {/* Status */}
        <div className="flex flex-col gap-[8px]">
          <label className="text-[13px] font-medium text-[var(--color-text-primary)]">Availability status</label>
          <div className="grid grid-cols-3 gap-[10px]">
            {STATUS_OPTIONS.map((opt) => {
              const isActive = status === opt.value
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setStatus(opt.value)}
                  className={`flex flex-col gap-[4px] px-[14px] py-[12px] rounded-[10px] border text-left transition-colors ${
                    isActive
                      ? 'border-[var(--color-brand-primary)] bg-[var(--color-brand-primary-muted)]'
                      : 'border-[var(--color-border-subtle)] bg-[var(--color-panel-bg)] hover:bg-[var(--color-page-bg)]'
                  }`}
                >
                  <span className={`text-[13px] font-semibold ${isActive ? 'text-[var(--color-brand-primary)]' : 'text-[var(--color-text-primary)]'}`}>
                    {opt.label}
                  </span>
                  <span className="text-[11px] leading-[16px] text-[var(--color-text-muted)]">
                    {opt.desc}
                  </span>
                </button>
              )
            })}
          </div>
        </div>

        {/* Add-ons section */}
        <div className="flex flex-col gap-[12px]">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-[14px] font-medium text-[var(--color-text-primary)]">Add-ons</p>
              <p className="text-[12px] text-[var(--color-text-muted)] mt-[2px]">
                {original.addons.length > 0
                  ? `${original.addons.length} add-on${original.addons.length > 1 ? 's' : ''} linked`
                  : 'No add-ons linked yet'}
              </p>
            </div>
            <button
              type="button"
              className="flex items-center gap-[6px] px-[12px] py-[7px] rounded-pill border border-[var(--color-border-subtle)] text-[13px] font-medium text-[var(--color-text-primary)] hover:bg-[var(--color-page-bg)] transition-colors"
            >
              <Plus size={13} />
              Manage add-ons
            </button>
          </div>
          {original.addons.length > 0 && (
            <div className="flex flex-col rounded-[10px] border border-[var(--color-border-subtle)] overflow-hidden">
              {menuMock.addons.filter((a) => (original.addons as readonly string[]).includes(a.id)).map((addon, idx) => (
                <div
                  key={addon.id}
                  className={`flex items-center justify-between px-[16px] py-[12px] ${
                    idx < original.addons.length - 1 ? 'border-b border-[var(--color-border-subtle)]' : ''
                  }`}
                >
                  <div className="flex items-center gap-[10px]">
                    <div className="w-[6px] h-[6px] rounded-full bg-[var(--color-brand-primary-muted)] border border-[var(--color-brand-primary)]" />
                    <span className="text-[14px] text-[var(--color-text-primary)]">{addon.name}</span>
                  </div>
                  <span className="text-[13px] text-[var(--color-text-muted)]">{addon.price}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Divider */}
        <div className="border-t border-[var(--color-border-subtle)]" />

        {/* Actions */}
        <div className="flex items-center gap-[12px]">
          <button
            type="button"
            onClick={handleDelete}
            className="flex items-center gap-[6px] px-[16px] py-[11px] rounded-pill border border-[#fde8e8] text-[14px] font-medium text-[#c4282d] hover:bg-[#fde8e8] transition-colors"
          >
            <Trash2 size={14} />
            Delete item
          </button>
          <div className="flex-1" />
          <button
            type="button"
            onClick={() => navigate(ROUTES.OWNER.MENU.absPath)}
            className="px-[20px] py-[11px] rounded-pill border border-[var(--color-border-subtle)] text-[14px] font-medium text-[var(--color-text-primary)] hover:bg-[var(--color-page-bg)] transition-colors"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={!name || !price}
            className="px-[20px] py-[11px] rounded-pill bg-[var(--color-brand-primary)] text-[14px] font-medium text-white hover:opacity-90 transition-opacity disabled:opacity-40"
          >
            Save changes
          </button>
        </div>
      </div>
    </OwnerShell>
  )
}
