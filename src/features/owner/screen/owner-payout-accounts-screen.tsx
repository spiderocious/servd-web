import { useEffect, useRef, useState } from "react";
import { Show } from "meemaw";
import { OwnerShell } from "../layout/owner-shell";
import { Modal } from "@ui/components/modal";
import { apiClient } from "@shared/services/api-client";
import { EP } from "@shared/constants/endpoints";
import { ApiError } from "@shared/types/api-error";
import { resolveError } from "@shared/api/codes";
import { useToast } from "@shared/context/toast-context";
import type { Bank, NameEnquiry, PayoutAccount } from "../types/payout";
import { GhostPill, PageHeader, ReportPage, StatusPill } from "./parts/report-ui";
import { FinanceTabBar } from "./owner-finance-screen";

function AccountRow({ account, onSetDefault }: Readonly<{ account: PayoutAccount; onSetDefault: (id: string) => void }>) {
  return (
    <div className="flex items-center gap-[16px] px-[16px] py-[16px] border-b border-[var(--color-border-subtle)] last:border-b-0">
      <div className="flex-1 min-w-0">
        <p className="text-[15px] font-medium text-[var(--color-text-primary)] leading-5">{account.accountName}</p>
        <p className="text-[13px] text-[var(--color-text-muted)] leading-[18px] mt-[2px]">{account.accountNumber}</p>
      </div>
      <Show when={account.isDefault}>
        <StatusPill tone="done" label="Default" />
      </Show>
      <Show when={!account.verified}>
        <StatusPill tone="neutral" label="Unverified" />
      </Show>
      <Show when={account.verified && !account.isDefault}>
        <GhostPill variant="outline" onClick={() => onSetDefault(account.id)}>
          Make default
        </GhostPill>
      </Show>
    </div>
  );
}

function AddAccountModal({
  open,
  onClose,
  banks,
  onAdded,
}: Readonly<{ open: boolean; onClose: () => void; banks: Bank[]; onAdded: () => void }>) {
  const { toast } = useToast();
  const [bankCode, setBankCode] = useState("");
  const [accountNumber, setAccountNumber] = useState("");
  const [resolved, setResolved] = useState<NameEnquiry | null>(null);
  const [resolving, setResolving] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [makeDefault, setMakeDefault] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (open) {
      setBankCode(banks[0]?.code ?? "");
      setAccountNumber("");
      setResolved(null);
      setMakeDefault(false);
    }
  }, [open, banks]);

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    if (!bankCode || accountNumber.trim().length !== 10) {
      setResolved(null);
      return;
    }
    debounceRef.current = setTimeout(async () => {
      setResolving(true);
      try {
        const res = await apiClient.post<NameEnquiry>(EP.OWNER_RESOLVE_ACCOUNT, {
          bankCode,
          accountNumber: accountNumber.trim(),
        });
        setResolved(res ?? null);
      } catch {
        setResolved({ accountName: "", resolved: false });
      } finally {
        setResolving(false);
      }
    }, 500);
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [bankCode, accountNumber]);

  async function handleSubmit() {
    if (!resolved?.resolved) {
      toast("Resolve a valid account number first.", "error");
      return;
    }
    setSubmitting(true);
    try {
      await apiClient.post(EP.OWNER_PAYOUT_ACCOUNTS, {
        bankCode,
        accountNumber: accountNumber.trim(),
        makeDefault,
      });
      toast("Payout account added", "success");
      onAdded();
      onClose();
    } catch (err) {
      toast(err instanceof ApiError ? resolveError(err).message : "Could not add the account.", "error");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal open={open} onClose={onClose} title="Add a payout account">
      <div className="flex flex-col gap-[16px]">
        <div className="flex flex-col gap-[6px]">
          <label htmlFor="bank" className="text-[13px] font-medium text-[var(--color-text-primary)]">
            Bank
          </label>
          <select
            id="bank"
            value={bankCode}
            onChange={(e) => setBankCode(e.target.value)}
            className="w-full rounded-[10px] border border-[var(--color-border-subtle)] bg-[var(--color-panel-bg)] px-[14px] py-[11px] text-[14px] text-[var(--color-text-primary)] outline-none focus:border-[var(--color-brand-primary)]"
          >
            {banks.map((b) => (
              <option key={b.code} value={b.code}>
                {b.name}
              </option>
            ))}
          </select>
        </div>
        <div className="flex flex-col gap-[6px]">
          <label htmlFor="account-number" className="text-[13px] font-medium text-[var(--color-text-primary)]">
            Account number
          </label>
          <input
            id="account-number"
            type="text"
            inputMode="numeric"
            maxLength={10}
            value={accountNumber}
            onChange={(e) => setAccountNumber(e.target.value.replace(/\D/g, ""))}
            placeholder="0123456789"
            className="w-full rounded-[10px] border border-[var(--color-border-subtle)] bg-[var(--color-panel-bg)] px-[14px] py-[11px] text-[14px] text-[var(--color-text-primary)] outline-none focus:border-[var(--color-brand-primary)]"
          />
          <Show when={resolving}>
            <p className="text-[12px] text-[var(--color-text-muted)]">Checking account…</p>
          </Show>
          <Show when={!resolving && !!resolved && resolved.resolved}>
            <p className="text-[12px] text-[var(--color-paid-fg)]">{resolved?.accountName}</p>
          </Show>
          <Show when={!resolving && !!resolved && !resolved.resolved}>
            <p className="text-[12px] text-[var(--color-text-danger)]">
              Couldn't verify that account. Check the bank and number.
            </p>
          </Show>
        </div>
        <label className="flex items-center gap-[8px] text-[13px] text-[var(--color-text-primary)]">
          <input
            type="checkbox"
            checked={makeDefault}
            onChange={(e) => setMakeDefault(e.target.checked)}
            className="size-[16px]"
          />
          Make this my default payout account
        </label>
        <button
          type="button"
          onClick={handleSubmit}
          disabled={submitting || !resolved?.resolved}
          className="mt-[4px] px-[20px] py-[11px] rounded-pill bg-[var(--color-brand-primary)] text-[14px] font-medium text-white hover:opacity-90 transition-opacity disabled:opacity-40"
        >
          {submitting ? "Adding…" : "Add account"}
        </button>
      </div>
    </Modal>
  );
}

/**
 * @figma-screen Owner · Finance · Payout accounts
 * @figma-node   —
 * @figma-url    —
 * @figma-status no-design
 * @figma-verified 2026-12-18
 * @route /owner/payouts/accounts
 * @figma-note NET-NEW screen with no Figma node — built beyond the design in sprint 004 Stage D
 *   (NOTE-16). Add/verify/default bank accounts for payouts. Gap: code-without-design.
 */
export function OwnerPayoutAccountsScreen() {
  const { toast } = useToast();
  const [accounts, setAccounts] = useState<PayoutAccount[]>([]);
  const [banks, setBanks] = useState<Bank[]>([]);
  const [loading, setLoading] = useState(true);
  const [addOpen, setAddOpen] = useState(false);

  async function loadAll() {
    setLoading(true);
    try {
      const [accountsRes, banksRes] = await Promise.all([
        apiClient.get<PayoutAccount[]>(EP.OWNER_PAYOUT_ACCOUNTS),
        apiClient.get<Bank[]>(EP.REF_BANKS, { skipAuth: true }),
      ]);
      setAccounts(accountsRes ?? []);
      setBanks(banksRes ?? []);
    } catch (err) {
      toast(err instanceof ApiError ? resolveError(err).message : "Could not load payout accounts.", "error");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handleSetDefault(id: string) {
    const prev = accounts;
    setAccounts((p) => p.map((a) => ({ ...a, isDefault: a.id === id })));
    try {
      await apiClient.patch(EP.OWNER_PAYOUT_ACCOUNT_DEFAULT(id), {});
      toast("Default payout account updated", "success");
    } catch (err) {
      setAccounts(prev);
      toast(err instanceof ApiError ? resolveError(err).message : "Could not update the default account.", "error");
    }
  }

  return (
    <OwnerShell pageTitle="Payout accounts">
      <FinanceTabBar />
      <ReportPage>
        <PageHeader
          title="Payout accounts"
          description="Bank accounts you can pay out to. An account must be verified before it can receive a payout."
          onExport={() => setAddOpen(true)}
        />
        {loading ? (
          <p className="text-[14px] text-[var(--color-text-muted)]">Loading payout accounts…</p>
        ) : (
          <>
            <div className="flex items-center justify-end">
              <button
                type="button"
                onClick={() => setAddOpen(true)}
                className="px-[16px] py-[9px] rounded-pill bg-[var(--color-brand-primary)] text-[14px] font-medium text-white hover:opacity-90 transition-opacity"
              >
                + Add account
              </button>
            </div>
            {accounts.length === 0 ? (
              <p className="py-[32px] text-center text-[14px] text-[var(--color-text-muted)]">
                No payout accounts yet. Add one to request a payout.
              </p>
            ) : (
              <div className="rounded-[12px] border border-[var(--color-border-subtle)] overflow-hidden">
                {accounts.map((a) => (
                  <AccountRow key={a.id} account={a} onSetDefault={handleSetDefault} />
                ))}
              </div>
            )}
          </>
        )}
      </ReportPage>
      <AddAccountModal open={addOpen} onClose={() => setAddOpen(false)} banks={banks} onAdded={() => void loadAll()} />
    </OwnerShell>
  );
}
