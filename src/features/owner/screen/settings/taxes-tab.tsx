import { useEffect, useState } from "react";
import { cn } from "@shared/utils/cn";
import { useToast } from "@shared/context/toast-context";
import { apiClient } from "@shared/services/api-client";
import { EP } from "@shared/constants/endpoints";
import { ApiError } from "@shared/types/api-error";
import { resolveError } from "@shared/api/codes";
import { formatMoney } from "@shared/utils/money";
import { Switch } from "@ui/primitives/switch";
import type {
  BranchView,
  TaxAppliesTo,
  TaxCalc,
  TaxChargeType,
  TaxComputation,
  TaxRuleInput,
  TaxRuleView,
} from "../../types/settings";
import {
  Drawer,
  Field,
  FieldRow,
  PillButton,
  RadioDot,
  RowMenu,
  SelectInput,
  Section,
  StatusPill,
  T,
  TextInput,
  ToggleCard,
} from "./shared";

const APPLIES_TO: { value: TaxAppliesTo; label: string }[] = [
  { value: "all", label: "All items" },
  { value: "dine_in", label: "Dine-in orders" },
  { value: "counter", label: "Counter orders" },
  { value: "drinks", label: "Drinks only" },
];

const appliesToLabel = (v: TaxAppliesTo) =>
  APPLIES_TO.find((a) => a.value === v)?.label ?? v;

const naira = (n: number) =>
  `₦${n.toLocaleString("en-NG", { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 })}`;

const rateLabel = (t: TaxRuleView) =>
  t.calc === "percent" ? `${(t.rateBps / 100).toFixed(2).replace(/\.?0+$/, "")}%` : `${naira(t.fixedMinor / 100)} per order`;

const COLS =
  "grid grid-cols-[230px_100px_160px_150px_170px_120px_minmax(66px,1fr)] items-center";

// @figma-node 208:58142 — Owner · Settings · Taxes (tab on /owner/settings/taxes). New-tax sub-frame
//   208:58884. Diverges: "prices-incl-tax / round / print on receipt" toggles dropped (no backend — NOTE-21);
//   Delete is a soft-delete→Paused.
export function TaxesTab() {
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  const [taxes, setTaxes] = useState<TaxRuleView[]>([]);
  const [branches, setBranches] = useState<BranchView[]>([]);
  const [editing, setEditing] = useState<TaxRuleView | "new" | null>(null);
  const [menuFor, setMenuFor] = useState<string | null>(null);
  const [example, setExample] = useState<TaxComputation | null>(null);

  async function load() {
    try {
      const [rules, branchList] = await Promise.all([
        apiClient.get<TaxRuleView[]>(EP.OWNER_TAXES),
        apiClient.get<BranchView[]>(EP.OWNER_BUSINESS_BRANCHES),
      ]);
      setTaxes(rules ?? []);
      setBranches(branchList ?? []);
    } catch (err) {
      toast(err instanceof ApiError ? resolveError(err).message : "Could not load taxes.", "error");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    apiClient
      .post<TaxComputation>(EP.OWNER_TAX_PREVIEW, { subtotalMinor: 500000, orderType: "dine_in" })
      .then(setExample)
      .catch(() => setExample(null));
  }, [taxes]);

  const branchLabel = (branchId: string | null) =>
    branchId == null ? "All branches" : (branches.find((b) => b.id === branchId)?.name ?? "Unknown branch");

  async function save(id: string | null, input: TaxRuleInput) {
    try {
      const saved = id
        ? await apiClient.patch<TaxRuleView>(EP.OWNER_TAX(id), input)
        : await apiClient.post<TaxRuleView>(EP.OWNER_TAXES, input);
      setTaxes((list) => (id ? list.map((t) => (t.id === id ? saved : t)) : [...list, saved]));
      toast(id ? `${saved.name} updated` : `${saved.name} created`, "success");
      setEditing(null);
    } catch (err) {
      toast(err instanceof ApiError ? resolveError(err).message : "Could not save this tax.", "error");
    }
  }

  async function toggleActive(t: TaxRuleView) {
    try {
      const saved = await apiClient.patch<TaxRuleView>(EP.OWNER_TAX(t.id), {
        branchId: t.branchId ?? undefined,
        name: t.name,
        rateBps: t.rateBps,
        fixedMinor: t.fixedMinor,
        calc: t.calc,
        type: t.type,
        appliesTo: t.appliesTo,
        active: !t.active,
        regNumber: t.regNumber ?? undefined,
        showOnReceipt: t.showOnReceipt,
      } satisfies TaxRuleInput);
      setTaxes((list) => list.map((x) => (x.id === t.id ? saved : x)));
      toast(`${t.name} ${saved.active ? "resumed" : "paused"}`, "info");
    } catch (err) {
      toast(err instanceof ApiError ? resolveError(err).message : "Could not update this tax.", "error");
    }
  }

  async function removeTax(t: TaxRuleView) {
    try {
      await apiClient.delete(EP.OWNER_TAX(t.id));
      // The backend soft-deletes (sets active=false) rather than removing the row —
      // reload so the list reflects that rather than optimistically dropping it.
      await load();
      toast(`${t.name} deactivated`, "info");
    } catch (err) {
      toast(err instanceof ApiError ? resolveError(err).message : "Could not remove this tax.", "error");
    }
  }

  if (loading) {
    return <p className="py-[48px] text-center text-[14px] text-[var(--color-text-muted)]">Loading taxes…</p>;
  }

  return (
    <div className="flex flex-col">
      <Section title="Tax settings" description="Taxes shown below are added at checkout, computed by the server for every order.">
        <p className={T.small}>
          Receipt tax-number display and price-rounding preferences aren&apos;t available yet
          as separate settings — they&apos;re not built on the backend for this stage.
        </p>
      </Section>

      <div className="flex w-full items-center gap-[10px] pb-[16px] pt-[24px]">
        <div className="flex min-w-0 flex-1 flex-col gap-[4px]">
          <h2 className={T.title}>Taxes and charges</h2>
          <p className={T.small}>
            Added to guest bills and shown on receipts. Changes apply to new orders only.
          </p>
        </div>
        <PillButton variant="primary" onClick={() => setEditing("new")}>
          {"+  New tax"}
        </PillButton>
      </div>

      <div className="w-full overflow-x-auto">
        <div role="table" aria-label="Taxes and charges" className="min-w-[996px]">
          <div role="row" className={cn(COLS, "border-b border-[var(--color-border-subtle)] py-[12px]")}>
            {["Name", "Rate", "Type", "Applies to", "Branches", "Status"].map((h) => (
              <span key={h} role="columnheader" className={cn(T.bodyMuted, h === "Type" && "pl-[16px]")}>
                {h}
              </span>
            ))}
            <span role="columnheader" aria-label="Actions" />
          </div>
          {taxes.length === 0 ? (
            <div className="py-[32px] text-center">
              <p className={T.bodyMuted}>No taxes yet. Add one to start charging it on new orders.</p>
            </div>
          ) : (
            taxes.map((t) => (
              <div key={t.id} role="row" className={cn(COLS, "border-b border-[var(--color-border-subtle)] py-[14px]")}>
                <button
                  type="button"
                  role="cell"
                  onClick={() => setEditing(t)}
                  className={cn(T.label, "truncate pr-[12px] text-left hover:underline")}
                >
                  {t.name}
                </button>
                <span role="cell" className={T.body}>{rateLabel(t)}</span>
                <span role="cell" className={cn(T.body, "pl-[16px]")}>
                  {t.type === "on_top" ? "Added on top" : "Included in price"}
                </span>
                <span role="cell" className={T.body}>{appliesToLabel(t.appliesTo)}</span>
                <span role="cell" className={T.body}>{branchLabel(t.branchId)}</span>
                <span role="cell" className="flex h-[20px] items-center">
                  <StatusPill tone={t.active ? "green" : "muted"}>{t.active ? "Active" : "Paused"}</StatusPill>
                </span>
                <span role="cell" className="relative flex h-[20px] items-center">
                  <RowMenu
                    open={menuFor === t.id}
                    onOpenChange={(o) => setMenuFor(o ? t.id : null)}
                    label={`Actions for ${t.name}`}
                    items={[
                      { label: "Edit", onSelect: () => setEditing(t) },
                      { label: t.active ? "Pause" : "Resume", onSelect: () => toggleActive(t) },
                      { label: "Delete", danger: true, onSelect: () => removeTax(t) },
                    ]}
                  />
                </span>
              </div>
            ))
          )}
        </div>
      </div>

      <div className="w-full rounded-b-[10px] bg-[var(--color-page-bg)] px-[16px] py-[14px]">
        <p className={T.bodyMuted}>
          {example && example.lines.length
            ? `Example: a ₦5,000 dish at a table comes to ${formatMoney(example.total)} (${example.lines
                .map((l) => `${formatMoney(l.amount)} ${l.name}`)
                .join(" + ")}).`
            : "Example: a ₦5,000 dish at a table stays ₦5,000 — no taxes are added on top."}
        </p>
      </div>
      <div className="h-[16px]" />

      {editing ? (
        <TaxDrawer
          key={editing === "new" ? "new" : editing.id}
          tax={editing === "new" ? null : editing}
          branches={branches}
          onClose={() => setEditing(null)}
          onSave={(input) => save(editing === "new" ? null : editing.id, input)}
        />
      ) : null}
    </div>
  );
}

/* ── New / edit tax drawer (208:59026) ───────────────────── */

function TaxDrawer({
  tax,
  branches,
  onClose,
  onSave,
}: {
  tax: TaxRuleView | null;
  branches: BranchView[];
  onClose: () => void;
  onSave: (input: TaxRuleInput) => void;
}) {
  const [name, setName] = useState(tax?.name ?? "");
  const [rate, setRate] = useState(
    tax ? (tax.calc === "percent" ? String(tax.rateBps / 100) : String(tax.fixedMinor / 100)) : "",
  );
  const [calc, setCalc] = useState<TaxCalc>(tax?.calc ?? "percent");
  const [type, setType] = useState<TaxChargeType>(tax?.type ?? "on_top");
  const [appliesTo, setAppliesTo] = useState<TaxAppliesTo>(tax?.appliesTo ?? "all");
  const [branchId, setBranchId] = useState<string>(tax?.branchId ?? "");
  const [regNumber, setRegNumber] = useState(tax?.regNumber ?? "");
  const [showOnReceipt, setShowOnReceipt] = useState(tax?.showOnReceipt ?? true);

  const r = Number.parseFloat(rate) || 0;
  const onTopTotal = calc === "percent" ? 5000 * (1 + r / 100) : 5000 + r;
  const includedTax = calc === "percent" ? 5000 - 5000 / (1 + r / 100) : Math.min(r, 5000);
  const valid = name.trim().length > 0 && r > 0;

  function submit() {
    onSave({
      branchId: branchId || undefined,
      name: name.trim(),
      rateBps: calc === "percent" ? Math.round(r * 100) : 0,
      fixedMinor: calc === "fixed" ? Math.round(r * 100) : 0,
      calc,
      type,
      appliesTo,
      active: tax?.active ?? true,
      regNumber: regNumber.trim() || undefined,
      showOnReceipt,
    });
  }

  return (
    <Drawer
      open
      title={tax ? "Edit tax" : "New tax"}
      onClose={onClose}
      footer={
        <>
          <PillButton onClick={onClose}>Cancel</PillButton>
          <PillButton variant="primary" disabled={!valid} onClick={submit}>
            {tax ? "Save changes" : "Create tax"}
          </PillButton>
        </>
      }
    >
      <Field label="Tax name" htmlFor="tax-name" hint="Shown on guest bills and receipts">
        <TextInput
          id="tax-name"
          autoFocus
          placeholder="e.g. Lagos consumption tax"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
      </Field>

      <FieldRow>
        <Field label="Rate" htmlFor="tax-rate">
          <div className="relative">
            <TextInput
              id="tax-rate"
              inputMode="decimal"
              placeholder="0"
              value={rate}
              onChange={(e) => setRate(e.target.value.replace(/[^\d.]/g, ""))}
              className={calc === "fixed" ? "pl-[26px] focus:pl-[25.5px]" : "pr-[30px]"}
            />
            <span
              className={cn(
                T.bodyMuted,
                "pointer-events-none absolute top-1/2 -translate-y-1/2",
                calc === "fixed" ? "left-[12px]" : "right-[12px]",
              )}
            >
              {calc === "fixed" ? "₦" : "%"}
            </span>
          </div>
        </Field>
        <Field label="Calculated as" htmlFor="tax-calc">
          <SelectInput id="tax-calc" value={calc} onChange={(e) => setCalc(e.target.value as TaxCalc)}>
            <option value="percent">Percentage of price</option>
            <option value="fixed">Fixed amount per order</option>
          </SelectInput>
        </Field>
      </FieldRow>

      <div className="flex flex-col gap-[8px]" role="radiogroup" aria-labelledby="tax-how">
        <p id="tax-how" className={T.fieldLabel}>How it is charged</p>
        {(
          [
            {
              id: "on_top" as const,
              title: "Added on top of the price",
              hint: `A ₦5,000 dish costs the guest ${naira(Math.round(onTopTotal * 100) / 100)}`,
            },
            {
              id: "included" as const,
              title: "Included in the price",
              hint: `A ₦5,000 dish stays ₦5,000, of which ${naira(Math.round(includedTax * 100) / 100)} is tax`,
            },
          ]
        ).map((o) => {
          const active = type === o.id;
          return (
            <button
              key={o.id}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => setType(o.id)}
              className={cn(
                "flex w-full items-start gap-[12px] rounded-[10px] px-[14px] py-[12px] text-left",
                active
                  ? "border-[1.5px] border-[var(--color-brand-primary)] bg-[var(--color-badge-bg)]"
                  : "border border-[var(--color-border-subtle)] hover:bg-[var(--color-page-bg)]",
              )}
            >
              <RadioDot checked={active} />
              <span className="flex min-w-0 flex-1 flex-col gap-[2px]">
                <span className={T.label}>{o.title}</span>
                <span className={T.small}>{o.hint}</span>
              </span>
            </button>
          );
        })}
      </div>

      <Field label="Applies to" htmlFor="tax-applies">
        <SelectInput id="tax-applies" value={appliesTo} onChange={(e) => setAppliesTo(e.target.value as TaxAppliesTo)}>
          {APPLIES_TO.map((a) => (
            <option key={a.value} value={a.value}>{a.label}</option>
          ))}
        </SelectInput>
      </Field>

      <Field label="Branch" htmlFor="tax-branch" optional hint="Leave as All branches unless this tax is local to one branch">
        <SelectInput id="tax-branch" value={branchId} onChange={(e) => setBranchId(e.target.value)}>
          <option value="">All branches</option>
          {branches.map((b) => (
            <option key={b.id} value={b.id}>{b.name}</option>
          ))}
        </SelectInput>
      </Field>

      <Field label="Registration number" optional htmlFor="tax-reg">
        <TextInput id="tax-reg" value={regNumber} onChange={(e) => setRegNumber(e.target.value)} />
      </Field>

      <ToggleCard>
        <div className="flex w-full items-center gap-[16px] px-[16px] py-[14px]">
          <p className={cn(T.label, "flex-1")}>Show on receipts</p>
          <Switch checked={showOnReceipt} onCheckedChange={setShowOnReceipt} aria-label="Show on receipts" />
        </div>
      </ToggleCard>
    </Drawer>
  );
}
