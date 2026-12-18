import { useEffect, useRef, useState } from 'react'
import { Repeat, Show } from 'meemaw'
import { X, ChevronDown, Plus, Check, Download, Copy, FileText, HelpCircle, VolumeX } from '@icons'
import { cn } from '@shared/utils/cn'
import { apiClient } from '@shared/services/api-client'
import { EP } from '@shared/constants/endpoints'
import { QrStage } from './new-table-drawer'
import type { OwnerTable, TableQrInfo } from '../types/tables'

const SWATCHES = ['#1e3a8a', '#c4282d', '#157f3d', '#86847f', '#1f1d1a']
const FRAME_OPTIONS: ('None' | 'Card' | 'Table tent' | 'Sticker')[] = ['None', 'Card', 'Table tent', 'Sticker']
const CTA_OPTIONS = ['Scan to order & pay', 'Scan to view menu', 'Scan to order']

function FieldLabel({ children, help }: { children: string; help?: boolean }) {
  return (
    <div className="flex items-center gap-[6px]">
      <span className="text-[14px] font-medium tracking-[-0.056px] text-[var(--color-text-primary)]">{children}</span>
      {help && <HelpCircle size={16} className="text-[var(--color-text-muted)]" />}
    </div>
  )
}

function CtaDropdown({
  options,
  value,
  onSelect,
  onClose,
}: {
  options: string[]
  value: string
  onSelect: (label: string) => void
  onClose: () => void
}) {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    function onClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) onClose()
    }
    document.addEventListener('mousedown', onClick)
    return () => document.removeEventListener('mousedown', onClick)
  }, [onClose])

  return (
    <div
      ref={ref}
      className="absolute left-0 right-0 top-[calc(100%+4px)] z-[100] flex flex-col gap-[2px] overflow-clip rounded-[12px] border border-[var(--color-border-subtle)] bg-[var(--color-panel-bg)] p-[6px] shadow-[0px_8px_24px_0px_#0000001f]"
    >
      <Repeat each={options}>
        {(opt) => {
          const selected = opt === value
          return (
            <button
              key={opt}
              type="button"
              onClick={() => {
                onSelect(opt)
                onClose()
              }}
              className={cn(
                'flex w-full items-center gap-[10px] rounded-[8px] px-[10px] py-2 text-left transition-colors',
                selected ? 'bg-[var(--color-kbd-bg)]' : 'hover:bg-[var(--color-page-bg)]',
              )}
            >
              <span className={cn('flex-1 text-[14px]', selected ? 'font-semibold' : 'font-medium', 'text-[var(--color-text-primary)]')}>
                {opt}
              </span>
              {selected && <Check size={16} className="text-[var(--color-brand-primary)]" />}
            </button>
          )
        }}
      </Repeat>
    </div>
  )
}

interface ViewQrDrawerProps {
  table: OwnerTable
  areaName: string
  onClose: () => void
  onTogglePause: () => void
}

export function ViewQrDrawer({ table, areaName, onClose, onTogglePause }: Readonly<ViewQrDrawerProps>) {
  const [label, setLabel] = useState(table.label)
  const [cta, setCta] = useState(CTA_OPTIONS[0])
  const [ctaOpen, setCtaOpen] = useState(false)
  const [color, setColor] = useState(SWATCHES[0])
  const [logoOn, setLogoOn] = useState(true)
  const [showUrl, setShowUrl] = useState(true)
  const [frame, setFrame] = useState<(typeof FRAME_OPTIONS)[number]>('Card')
  const [copied, setCopied] = useState(false)
  const [qrInfo, setQrInfo] = useState<TableQrInfo | null>(null)
  const [scanCount, setScanCount] = useState<number | null>(null)

  useEffect(() => {
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = prev }
  }, [])

  useEffect(() => {
    let cancelled = false
    async function load() {
      try {
        const [qrRes, scansRes] = await Promise.all([
          apiClient.get<TableQrInfo>(EP.OWNER_TABLE_QR(table.id)),
          apiClient.get<{ count: number }>(EP.OWNER_TABLE_SCANS(table.id)),
        ])
        if (cancelled) return
        setQrInfo(qrRes ?? null)
        setScanCount(scansRes?.count ?? null)
      } catch {
        // non-fatal: QR/scan info is supplementary to the drawer's main fields
      }
    }
    void load()
    return () => { cancelled = true }
  }, [table.id])

  function copyLink() {
    navigator.clipboard?.writeText(qrInfo?.url ?? '')
    setCopied(true)
    setTimeout(() => setCopied(false), 1500)
  }

  return (
    <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label="View QR code">
      <div className="absolute inset-0 bg-[var(--color-overlay)]" onClick={onClose} aria-hidden="true" />

      <div className="absolute inset-y-0 right-0 flex w-full max-w-[480px] flex-col bg-[var(--color-panel-bg)] shadow-[-8px_0px_16px_0px_#0000002e] max-sm:inset-x-0 max-sm:top-auto max-sm:max-h-[90dvh] max-sm:max-w-full max-sm:rounded-t-[16px]">
        {/* Header */}
        <div className="flex items-start justify-between border-b border-[var(--color-border-subtle)] px-6 py-[18px]">
          <div className="flex flex-col gap-px">
            <p className="text-[16px] font-medium tracking-[-0.096px] text-[var(--color-text-primary)]">{table.label}</p>
            <p className="text-[13px] text-[var(--color-text-muted)]">
              {areaName} · {table.seats} seats{scanCount !== null ? ` · ${scanCount} scans today` : ''}
            </p>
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

        {/* Body */}
        <div className="flex flex-1 flex-col gap-5 overflow-y-auto px-6 pt-6">
          <div className="flex flex-col gap-2">
            <FieldLabel help>QR code</FieldLabel>
            <QrStage label={cta} caption={label} url={qrInfo?.url ?? 'Loading…'} />
          </div>

          <div className="flex gap-3">
            <div className="flex flex-1 flex-col gap-[6px]">
              <FieldLabel>Label on the QR</FieldLabel>
              <input
                value={label}
                onChange={(e) => setLabel(e.target.value)}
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
                <CtaDropdown options={CTA_OPTIONS} value={cta} onSelect={setCta} onClose={() => setCtaOpen(false)} />
              </Show>
            </div>
          </div>

          <div className="flex flex-col gap-[6px]">
            <FieldLabel>Table link</FieldLabel>
            <div className="flex h-10 items-center gap-2 rounded-[8px] border border-[var(--color-border-subtle)] bg-[var(--color-page-bg)] px-3">
              <span className="flex-1 truncate text-[14px] text-[var(--color-text-muted)]">{qrInfo?.url ?? 'Loading…'}</span>
              <button
                type="button"
                onClick={copyLink}
                className="shrink-0 text-[13px] font-semibold text-[var(--color-brand-primary)]"
              >
                {copied ? 'Copied!' : 'Copy'}
              </button>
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

          <button
            type="button"
            onClick={onTogglePause}
            className="flex items-center justify-center gap-2 rounded-pill border border-[var(--color-border-subtle)] py-[11px] text-[14px] font-medium text-[var(--color-text-primary)]"
          >
            <VolumeX size={16} />
            {table.status === 'paused' ? 'Resume ordering' : 'Pause ordering'}
          </button>
        </div>

        {/* Footer */}
        <div className="flex shrink-0 flex-col gap-2 border-t border-[var(--color-border-subtle)] px-6 py-4">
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
              onClick={copyLink}
              className="flex flex-1 items-center justify-center gap-2 rounded-pill border border-[var(--color-border-subtle)] py-[11px] text-[14px] font-medium text-[var(--color-text-primary)]"
            >
              <Copy size={16} />
              {copied ? 'Copied!' : 'Copy link'}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
