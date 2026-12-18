import { useEffect, useRef, useState } from 'react'
import { Repeat, Show } from 'meemaw'
import { X, ChevronDown, Minus, Plus, Check, QrCode, Download, Copy, FileText, HelpCircle } from '@icons'
import { cn } from '@shared/utils/cn'
import { apiClient } from '@shared/services/api-client'
import { EP } from '@shared/constants/endpoints'
import { ApiError } from '@shared/types/api-error'
import { resolveError } from '@shared/api/codes'
import { useToast } from '@shared/context/toast-context'
import type { OwnerArea, OwnerTable, TableQrInfo } from '../types/tables'
import type { MenuGroup } from '../types/menu'

type Step = 1 | 2 | 3 | 'done'

interface NewTableDrawerProps {
  branchId: string
  areas: OwnerArea[]
  onAddArea: (name: string) => Promise<OwnerArea | null>
  onClose: () => void
  onDone: (table: OwnerTable) => void
}

const STEP_LABELS: { step: 1 | 2 | 3; label: string }[] = [
  { step: 1, label: 'Table details' },
  { step: 2, label: 'Ordering' },
  { step: 3, label: 'QR code' },
]

const STEP_SUBTITLES: Record<1 | 2 | 3, string> = {
  1: 'Where is this table?',
  2: 'How guests order from it',
  3: 'Style the code guests scan',
}

const SWATCHES = ['#1e3a8a', '#c4282d', '#157f3d', '#86847f', '#1f1d1a']
const FRAME_OPTIONS: ('None' | 'Card' | 'Table tent' | 'Sticker')[] = ['None', 'Card', 'Table tent', 'Sticker']
const CTA_OPTIONS = ['Scan to order & pay', 'Scan to view menu', 'Scan to order']

function Stepper({ current }: { current: 1 | 2 | 3 }) {
  return (
    <div className="flex gap-2 border-b border-[var(--color-border-subtle)] px-6 pb-4 pt-1">
      <Repeat each={STEP_LABELS}>
        {(s) => {
          const state = s.step < current ? 'done' : s.step === current ? 'active' : 'upcoming'
          return (
            <div key={s.step} className="flex flex-1 flex-col gap-2">
              <div
                className={cn(
                  'h-1 w-full rounded-[2px]',
                  state === 'upcoming' ? 'bg-[var(--color-kbd-bg)]' : 'bg-[var(--color-brand-primary)]',
                )}
              />
              <div className="flex items-center gap-[6px]">
                <div
                  className={cn(
                    'flex size-[18px] shrink-0 items-center justify-center rounded-full text-[10px] font-semibold',
                    state === 'upcoming' && 'border border-[var(--color-border-subtle)] text-[var(--color-text-muted)]',
                    state !== 'upcoming' && 'bg-[var(--color-brand-primary)] text-white',
                  )}
                >
                  {state === 'done' ? <Check size={10} /> : s.step}
                </div>
                <span
                  className={cn(
                    'whitespace-nowrap text-[12px]',
                    state === 'upcoming' ? 'font-medium text-[var(--color-text-muted)]' : 'font-semibold text-[var(--color-text-primary)]',
                  )}
                >
                  {s.label}
                </span>
              </div>
            </div>
          )
        }}
      </Repeat>
    </div>
  )
}

function FieldLabel({ children, optional, help }: { children: string; optional?: boolean; help?: boolean }) {
  return (
    <div className="flex items-center gap-[6px]">
      <span className="text-[14px] font-medium tracking-[-0.056px] text-[var(--color-text-primary)]">{children}</span>
      {optional && <span className="text-[13px] text-[var(--color-text-muted)]">(optional)</span>}
      {help && <HelpCircle size={16} className="text-[var(--color-text-muted)]" />}
    </div>
  )
}

function Dropdown({
  options,
  value,
  onSelect,
  onClose,
  onAddNew,
}: {
  options: { label: string; meta?: string }[]
  value: string
  onSelect: (label: string) => void
  onClose: () => void
  onAddNew?: (label: string) => void
}) {
  const ref = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const [adding, setAdding] = useState(false)
  const [newLabel, setNewLabel] = useState('')

  useEffect(() => {
    function onClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) onClose()
    }
    document.addEventListener('mousedown', onClick)
    return () => document.removeEventListener('mousedown', onClick)
  }, [onClose])

  useEffect(() => {
    if (adding) inputRef.current?.focus()
  }, [adding])

  function commitNewArea() {
    const trimmed = newLabel.trim()
    if (trimmed) onAddNew?.(trimmed)
    onClose()
  }

  return (
    <div
      ref={ref}
      className="absolute left-0 right-0 top-[calc(100%+4px)] z-[100] flex flex-col gap-[2px] overflow-clip rounded-[12px] border border-[var(--color-border-subtle)] bg-[var(--color-panel-bg)] p-[6px] shadow-[0px_8px_24px_0px_#0000001f]"
    >
      <Repeat each={options}>
        {(opt) => {
          const selected = opt.label === value
          return (
            <button
              key={opt.label}
              type="button"
              onClick={() => {
                onSelect(opt.label)
                onClose()
              }}
              className={cn(
                'flex w-full items-center gap-[10px] rounded-[8px] px-[10px] py-2 text-left transition-colors',
                selected ? 'bg-[var(--color-kbd-bg)]' : 'hover:bg-[var(--color-page-bg)]',
              )}
            >
              <span className={cn('flex-1 text-[14px]', selected ? 'font-semibold' : 'font-medium', 'text-[var(--color-text-primary)]')}>
                {opt.label}
              </span>
              {opt.meta && <span className="text-[13px] text-[var(--color-text-muted)]">{opt.meta}</span>}
              {selected && <Check size={16} className="text-[var(--color-brand-primary)]" />}
            </button>
          )
        }}
      </Repeat>
      {onAddNew && (
        <>
          <div className="py-1" role="separator">
            <div className="h-px w-full bg-[var(--color-border-subtle)]" />
          </div>
          {adding ? (
            <div className="flex w-full items-center gap-[10px] rounded-[8px] px-[10px] py-[9px]">
              <Plus size={16} className="shrink-0 text-[var(--color-brand-primary)]" />
              <input
                ref={inputRef}
                value={newLabel}
                onChange={(e) => setNewLabel(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') commitNewArea()
                  if (e.key === 'Escape') onClose()
                }}
                onBlur={commitNewArea}
                placeholder="Area name"
                className="w-full min-w-0 flex-1 bg-transparent text-[14px] font-medium text-[var(--color-text-primary)] outline-none placeholder:text-[var(--color-text-muted)]"
              />
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setAdding(true)}
              className="flex w-full items-center gap-[10px] rounded-[8px] px-[10px] py-[9px] text-left"
            >
              <Plus size={16} className="text-[var(--color-brand-primary)]" />
              <span className="text-[14px] font-medium text-[var(--color-brand-primary)]">Add a new area</span>
            </button>
          )}
        </>
      )}
    </div>
  )
}

export function QrStage({ label, caption, url }: { label: string; caption: string; url: string }) {
  return (
    <div className="relative h-[300px] overflow-hidden rounded-[12px] border border-[var(--color-border-subtle)] bg-[radial-gradient(circle,_var(--color-border-subtle)_1px,_transparent_1px)] bg-[length:16px_16px]">
      <div className="absolute left-1/2 top-[15px] flex w-[194px] -translate-x-1/2 flex-col items-center gap-[10px] rounded-[14px] border border-[var(--color-border-subtle)] bg-[var(--color-panel-bg)] px-[18px] py-[14px] shadow-[0px_6px_9px_0px_#00000014]">
        <p className="text-[15px] tracking-[-0.06px] text-[var(--color-brand-primary)]">{label}</p>
        <div className="relative flex size-[156px] items-center justify-center rounded-[8px] bg-[var(--color-kbd-bg)]">
          <QrCode size={96} className="text-[var(--color-text-primary)]" />
          <div className="absolute flex size-[35px] items-center justify-center rounded-[9px] bg-[var(--color-brand-primary)]">
            <span className="text-[19px] font-medium text-white">S</span>
          </div>
        </div>
        <div className="flex flex-col items-center gap-px">
          <p className="text-[16px] font-medium tracking-[-0.096px] text-[var(--color-text-primary)]">{caption}</p>
          <p className="text-[13px] tracking-[-0.026px] text-[var(--color-text-muted)]">{url}</p>
        </div>
      </div>
    </div>
  )
}

export function NewTableDrawer({ branchId, areas, onAddArea, onClose, onDone }: Readonly<NewTableDrawerProps>) {
  const { toast } = useToast()
  const [step, setStep] = useState<Step>(1)
  const [tableName, setTableName] = useState('Table 8')
  const [area, setArea] = useState(areas[0]?.name ?? '')
  const [seats, setSeats] = useState(4)
  const [areaOpen, setAreaOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [createdTable, setCreatedTable] = useState<OwnerTable | null>(null)
  const [qrInfo, setQrInfo] = useState<TableQrInfo | null>(null)

  async function addArea(name: string) {
    const created = await onAddArea(name)
    if (created) setArea(created.name)
  }

  const [acceptOrders, setAcceptOrders] = useState(true)
  const [menuGroups, setMenuGroups] = useState<MenuGroup[]>([])
  const [selectedGroupIds, setSelectedGroupIds] = useState<string[]>([])

  useEffect(() => {
    void apiClient
      .get<MenuGroup[]>(EP.OWNER_MENU_GROUPS)
      .then((res) => setMenuGroups(res ?? []))
      .catch(() => {})
  }, [])

  const [qrLabel, setQrLabel] = useState('Table 8')
  const [qrLabelTouched, setQrLabelTouched] = useState(false)
  const [cta, setCta] = useState(CTA_OPTIONS[0])
  const [ctaOpen, setCtaOpen] = useState(false)
  const [frame, setFrame] = useState<(typeof FRAME_OPTIONS)[number]>('Card')
  const [color, setColor] = useState(SWATCHES[0])
  const [logoOn, setLogoOn] = useState(true)
  const [showUrl, setShowUrl] = useState(true)

  const qrUrl = qrInfo?.url ?? ''
  const effectiveQrLabel = qrLabelTouched ? qrLabel : tableName

  useEffect(() => {
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = prev }
  }, [])

  async function handleContinue() {
    if (step === 1) {
      setStep(2)
      return
    }
    if (step === 2) {
      setStep(3)
      return
    }
    // step 3 -> create the table for real, then mint its QR
    setSaving(true)
    try {
      const matchedArea = areas.find((a) => a.name === area)
      const res = await apiClient.post<OwnerTable>(EP.OWNER_TABLES, {
        branchId,
        areaId: matchedArea?.id ?? null,
        label: tableName,
        seats,
      })
      if (!res) throw new Error('No table returned')
      const table = res
      if (!acceptOrders) {
        await apiClient.post(EP.OWNER_TABLE_PAUSE(table.id), {})
        table.status = 'paused'
      }
      if (selectedGroupIds.length > 0) {
        await apiClient.patch(EP.OWNER_TABLE_MENU_GROUPS(table.id), { menuGroupIds: selectedGroupIds })
        table.menuGroupIds = selectedGroupIds
      }
      const qrRes = await apiClient.get<TableQrInfo>(EP.OWNER_TABLE_QR(table.id))
      setCreatedTable(table)
      setQrInfo(qrRes ?? null)
      setStep('done')
    } catch (err) {
      toast(err instanceof ApiError ? resolveError(err).message : 'Could not create the table.', 'error')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label="New table">
      <div className="absolute inset-0 bg-[var(--color-overlay)]" onClick={step === 'done' ? undefined : onClose} aria-hidden="true" />

      <div className="absolute inset-y-0 right-0 flex w-full max-w-[480px] flex-col bg-[var(--color-panel-bg)] shadow-[-8px_0px_16px_0px_#0000002e] max-sm:inset-x-0 max-sm:top-auto max-sm:max-h-[90dvh] max-sm:max-w-full max-sm:rounded-t-[16px]">
        {/* Header */}
        <div className="flex items-start justify-between px-6 py-[18px]">
          <div className="flex flex-col gap-px">
            <p className="text-[16px] font-medium tracking-[-0.096px] text-[var(--color-text-primary)]">
              {step === 'done' ? 'Table created' : 'New table'}
            </p>
            {step !== 'done' && (
              <p className="text-[13px] text-[var(--color-text-muted)]">
                Step {step} of 3 · {STEP_SUBTITLES[step]}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="flex size-6 items-center justify-center text-[var(--color-text-primary)]"
          >
            <X size={20} />
          </button>
        </div>

        {step !== 'done' && <Stepper current={step} />}

        {/* Body */}
        <div className="flex flex-1 flex-col gap-5 overflow-y-auto px-6 pt-6">
          <Show when={step === 1}>
            <div className="flex flex-col gap-[6px]">
              <FieldLabel>Table name</FieldLabel>
              <input
                value={tableName}
                onChange={(e) => setTableName(e.target.value)}
                className="h-10 rounded-[8px] border-[1.5px] border-[var(--color-brand-primary)] bg-[var(--color-panel-bg)] px-3 text-[14px] tracking-[-0.056px] text-[var(--color-text-primary)] outline-none"
              />
              <p className="text-[13px] tracking-[-0.026px] text-[var(--color-text-muted)]">
                ↳ Shown to guests and on the kitchen ticket
              </p>
            </div>

            <div className="flex gap-3">
              <div className="relative flex flex-1 flex-col gap-[6px]">
                <FieldLabel>Area</FieldLabel>
                <button
                  type="button"
                  onClick={() => setAreaOpen((v) => !v)}
                  className="flex h-10 items-center gap-2 rounded-[8px] border border-[var(--color-border-subtle)] bg-[var(--color-panel-bg)] px-3 text-left"
                >
                  <span className="flex-1 text-[14px] tracking-[-0.056px] text-[var(--color-text-primary)]">{area || 'Select an area'}</span>
                  <ChevronDown size={18} className="text-[var(--color-text-muted)]" />
                </button>
                <Show when={areaOpen}>
                  <Dropdown
                    options={areas.map((a) => ({ label: a.name, meta: `${a.tableCount ?? 0} tables` }))}
                    value={area}
                    onSelect={setArea}
                    onClose={() => setAreaOpen(false)}
                    onAddNew={addArea}
                  />
                </Show>
              </div>
              <div className="flex w-[132px] shrink-0 flex-col gap-[6px]">
                <FieldLabel>Seats</FieldLabel>
                <div className="flex h-10 items-center justify-between rounded-[8px] border border-[var(--color-border-subtle)] px-[6px]">
                  <button
                    type="button"
                    onClick={() => setSeats((n) => Math.max(1, n - 1))}
                    className="flex size-7 items-center justify-center rounded-[6px] bg-[var(--color-kbd-bg)] text-[var(--color-text-primary)]"
                  >
                    <Minus size={16} />
                  </button>
                  <span className="text-[15px] tracking-[-0.06px] text-[var(--color-text-primary)]">{seats}</span>
                  <button
                    type="button"
                    onClick={() => setSeats((n) => n + 1)}
                    className="flex size-7 items-center justify-center rounded-[6px] bg-[var(--color-kbd-bg)] text-[var(--color-text-primary)]"
                  >
                    <Plus size={16} />
                  </button>
                </div>
              </div>
            </div>
          </Show>

          <Show when={step === 2}>
            <div className="flex items-center gap-3 rounded-[12px] bg-[var(--color-page-bg)] px-[14px] py-3">
              <div className="flex size-8 shrink-0 items-center justify-center rounded-[8px] bg-[var(--color-badge-bg)]">
                <span className="text-[12px] font-semibold text-[var(--color-brand-primary)]">
                  {tableName.replace('Table ', 'T')}
                </span>
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-[14px] font-semibold text-[var(--color-text-primary)]">{tableName}</p>
                <p className="text-[12px] text-[var(--color-text-muted)]">
                  {area} · {seats} seats
                </p>
              </div>
              <button type="button" onClick={() => setStep(1)} className="text-[13px] font-semibold text-[var(--color-brand-primary)]">
                Edit
              </button>
            </div>

            <div className="flex flex-col gap-2">
              <span className="text-[14px] font-medium text-[var(--color-text-primary)]">Menu groups on this table</span>
              {menuGroups.length === 0 ? (
                <p className="rounded-[12px] border border-dashed border-[var(--color-border-subtle)] px-[14px] py-[10px] text-[13px] text-[var(--color-text-muted)]">
                  You haven't created any menus yet — this table will show your full menu to guests
                  until you add one.
                </p>
              ) : (
                <>
                  <p className="text-[13px] text-[var(--color-text-muted)]">
                    Leave all unchecked to show the full menu.
                  </p>
                  <div className="flex flex-col gap-1 rounded-[12px] border border-[var(--color-border-subtle)] p-1">
                    <Repeat each={menuGroups}>
                      {(g) => {
                        const selected = selectedGroupIds.includes(g.id)
                        return (
                          <button
                            key={g.id}
                            type="button"
                            role="checkbox"
                            aria-checked={selected}
                            onClick={() =>
                              setSelectedGroupIds((prev) =>
                                selected ? prev.filter((id) => id !== g.id) : [...prev, g.id],
                              )
                            }
                            className={cn(
                              'flex w-full items-center gap-[10px] rounded-[8px] px-[10px] py-2 text-left transition-colors',
                              selected ? 'bg-[var(--color-kbd-bg)]' : 'hover:bg-[var(--color-page-bg)]',
                            )}
                          >
                            <span className={cn('flex-1 text-[14px]', selected ? 'font-semibold' : 'font-medium', 'text-[var(--color-text-primary)]')}>
                              {g.name}
                            </span>
                            {selected && <Check size={16} className="text-[var(--color-brand-primary)]" />}
                          </button>
                        )
                      }}
                    </Repeat>
                  </div>
                </>
              )}
            </div>

            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-[14px] font-medium text-[var(--color-text-primary)]">Accept orders from this table</p>
                <p className="text-[13px] text-[var(--color-text-muted)]">Turn off to pause ordering without reprinting the QR</p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={acceptOrders}
                onClick={() => setAcceptOrders((v) => !v)}
                className={cn(
                  'relative block h-5 w-9 shrink-0 rounded-full transition-colors',
                  acceptOrders ? 'bg-[var(--color-brand-primary)]' : 'bg-[var(--color-border-subtle)]',
                )}
              >
                <span className={cn('absolute top-[3px] left-[3px] size-[14px] rounded-full bg-white transition-transform', acceptOrders && 'translate-x-4')} />
              </button>
            </div>
          </Show>

          <Show when={step === 3}>
            <div className="flex flex-col gap-2">
              <FieldLabel help>QR code</FieldLabel>
              <QrStage label={cta} caption={effectiveQrLabel} url="Generated after you create the table" />
            </div>

            <div className="flex gap-3">
              <div className="flex flex-1 flex-col gap-[6px]">
                <FieldLabel>Label on the QR</FieldLabel>
                <input
                  value={effectiveQrLabel}
                  onChange={(e) => {
                    setQrLabel(e.target.value)
                    setQrLabelTouched(true)
                  }}
                  className="h-10 rounded-[8px] border border-[var(--color-border-subtle)] bg-[var(--color-panel-bg)] px-3 text-[14px] text-[var(--color-text-primary)] outline-none focus:border-[var(--color-brand-primary)]"
                />
              </div>
              <div className="relative flex flex-1 flex-col gap-[6px]">
                <FieldLabel>Call to action</FieldLabel>
                <button
                  type="button"
                  onClick={() => setCtaOpen((v) => !v)}
                  className="flex h-10 items-center gap-2 rounded-[8px] border border-[var(--color-border-subtle)] bg-[var(--color-panel-bg)] px-3 text-left"
                >
                  <span className="flex-1 truncate text-[14px] text-[var(--color-text-primary)]">{cta}</span>
                  <ChevronDown size={18} className="shrink-0 text-[var(--color-text-muted)]" />
                </button>
                <Show when={ctaOpen}>
                  <Dropdown
                    options={CTA_OPTIONS.map((label) => ({ label }))}
                    value={cta}
                    onSelect={setCta}
                    onClose={() => setCtaOpen(false)}
                  />
                </Show>
              </div>
            </div>

            <div className="flex flex-col gap-[10px]">
              <div className="flex items-center justify-between">
                <FieldLabel help>Colour</FieldLabel>
                <span className="text-[13px] text-[var(--color-text-muted)]">{color.toUpperCase()}</span>
              </div>
              <div className="flex items-center gap-[10px]">
                <Repeat each={SWATCHES}>
                  {(sw) => (
                    <button
                      key={sw}
                      type="button"
                      onClick={() => setColor(sw)}
                      aria-label={`Colour ${sw}`}
                      className={cn('size-[30px] rounded-full', color === sw && 'ring-2 ring-offset-2 ring-[var(--color-brand-primary)]')}
                      style={{ backgroundColor: sw }}
                    />
                  )}
                </Repeat>
                <button
                  type="button"
                  aria-label="Custom colour"
                  className="flex size-[30px] items-center justify-center rounded-full border-[1.5px] border-dashed border-[var(--color-border-subtle)]"
                >
                  <Plus size={14} className="text-[var(--color-text-muted)]" />
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between">
              <FieldLabel help>Logo in the centre</FieldLabel>
              <button
                type="button"
                role="switch"
                aria-checked={logoOn}
                onClick={() => setLogoOn((v) => !v)}
                className={cn('relative block h-5 w-9 shrink-0 rounded-full transition-colors', logoOn ? 'bg-[var(--color-brand-primary)]' : 'bg-[var(--color-border-subtle)]')}
              >
                <span className={cn('absolute top-[3px] left-[3px] size-[14px] rounded-full bg-white transition-transform', logoOn && 'translate-x-4')} />
              </button>
            </div>

            <div className="flex items-center justify-between">
              <FieldLabel help>Show url</FieldLabel>
              <button
                type="button"
                role="switch"
                aria-checked={showUrl}
                onClick={() => setShowUrl((v) => !v)}
                className={cn('relative block h-5 w-9 shrink-0 rounded-full transition-colors', showUrl ? 'bg-[var(--color-brand-primary)]' : 'bg-[var(--color-border-subtle)]')}
              >
                <span className={cn('absolute top-[3px] left-[3px] size-[14px] rounded-full bg-white transition-transform', showUrl && 'translate-x-4')} />
              </button>
            </div>

            <div className="flex flex-col gap-[10px]">
              <FieldLabel help>Frame</FieldLabel>
              <div className="flex gap-2">
                <Repeat each={FRAME_OPTIONS}>
                  {(opt) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => setFrame(opt)}
                      className={cn(
                        'flex-1 rounded-[8px] border py-[9px] text-[13px] tracking-[-0.026px]',
                        frame === opt
                          ? 'border-[1.5px] border-[var(--color-brand-primary)] bg-[var(--color-badge-bg)] text-[var(--color-brand-primary)]'
                          : 'border-[var(--color-border-subtle)] text-[var(--color-text-primary)]',
                      )}
                    >
                      {opt}
                    </button>
                  )}
                </Repeat>
              </div>
            </div>

            <div className="flex flex-col gap-1 pb-6">
              <p className="text-[14px] text-[var(--color-text-primary)]">Card · 10 × 15 cm</p>
              <p className="text-[13px] text-[var(--color-text-muted)]">
                Prints sharp at any size. Scans from up to 1.5 m away in low light.
              </p>
            </div>
          </Show>

          <Show when={step === 'done'}>
            <div className="flex flex-col items-center gap-3 pt-6">
              <div className="flex size-14 items-center justify-center rounded-full bg-[var(--color-positive-bg)]">
                <Check size={24} className="text-[var(--color-positive-fg)]" />
              </div>
              <p className="text-[22px] font-semibold text-[var(--color-text-primary)]">{tableName} is ready</p>
              <p className="max-w-[380px] text-center text-[14px] text-[var(--color-text-muted)]">
                Guests at {tableName} on the {area} can scan to order once you place the QR code.
              </p>
            </div>

            <QrStage label={cta} caption={effectiveQrLabel} url={qrUrl} />

            <div className="flex flex-col gap-2 pb-6">
              <div className="flex overflow-clip rounded-pill bg-[var(--color-brand-primary)]">
                <button type="button" className="flex flex-1 items-center justify-center gap-2 py-[11px] text-[14px] font-medium text-white">
                  <Download size={16} />
                  Download PNG
                </button>
                <div className="w-px self-stretch bg-white/30" />
                <button type="button" className="flex items-center gap-[6px] py-[11px] pl-[14px] pr-4 text-[13px] font-semibold text-white">
                  PNG
                  <ChevronDown size={16} />
                </button>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  className="flex flex-1 items-center justify-center gap-2 rounded-pill border border-[var(--color-border-subtle)] py-[11px] text-[14px] font-medium text-[var(--color-text-primary)]"
                >
                  <FileText size={16} />
                  Print
                </button>
                <button
                  type="button"
                  onClick={() => navigator.clipboard?.writeText(qrUrl)}
                  className="flex flex-1 items-center justify-center gap-2 rounded-pill border border-[var(--color-border-subtle)] py-[11px] text-[14px] font-medium text-[var(--color-text-primary)]"
                >
                  <Copy size={16} />
                  Copy link
                </button>
              </div>
            </div>
          </Show>
        </div>

        {/* Footer */}
        <div className="flex shrink-0 items-start justify-end gap-[10px] border-t border-[var(--color-border-subtle)] px-6 py-4">
          <Show when={step !== 'done'}>
            <button
              type="button"
              disabled={saving}
              onClick={() => (step === 1 ? onClose() : setStep((s) => (s === 3 ? 2 : 1) as Step))}
              className="rounded-pill border border-[var(--color-border-subtle)] px-[14px] py-[9px] text-[14px] font-medium text-[var(--color-text-primary)] disabled:opacity-50"
            >
              {step === 1 ? 'Cancel' : 'Back'}
            </button>
            <button
              type="button"
              disabled={saving || (step === 1 && !area)}
              onClick={handleContinue}
              className="rounded-pill bg-[var(--color-brand-primary)] px-[14px] py-[9px] text-[14px] font-medium text-white disabled:opacity-50"
            >
              {step === 3 ? (saving ? 'Creating…' : 'Create table & QR') : 'Continue'}
            </button>
          </Show>
          <Show when={step === 'done'}>
            <button
              type="button"
              onClick={() => {
                setStep(1)
                setCreatedTable(null)
                setQrInfo(null)
              }}
              className="flex items-center gap-2 rounded-pill border border-[var(--color-border-subtle)] px-[14px] py-[9px] text-[14px] font-medium text-[var(--color-text-primary)]"
            >
              <Plus size={16} />
              Add another table
            </button>
            <button
              type="button"
              onClick={() => createdTable && onDone({ ...createdTable, qrUrl: qrInfo?.url })}
              className="flex items-center gap-2 rounded-pill bg-[var(--color-brand-primary)] px-[14px] py-[9px] text-[14px] font-medium text-white"
            >
              <Check size={16} />
              Done
            </button>
          </Show>
        </div>
      </div>
    </div>
  )
}
