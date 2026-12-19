import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Show } from "meemaw";
import { ROUTES } from "@shared/constants/routes";
import { OwnerShell } from "../layout/owner-shell";
import { Modal } from "@ui/components/modal";
import { apiClient } from "@shared/services/api-client";
import { EP } from "@shared/constants/endpoints";
import { ApiError } from "@shared/types/api-error";
import { resolveError } from "@shared/api/codes";
import { useToast } from "@shared/context/toast-context";
import { formatMoney } from "@shared/utils/money";
import type { Payout, PayoutAccount, PayoutBalance } from "../types/payout";
import {
  DataTable,
  Drawer,
  DetailLines,
  GhostPill,
  PageHeader,
  ReportPage,
  StatGrid,
  StatusPill,
  type Column,
  type PillTone,
  type Stat,
} from "./parts/report-ui";
import { FinanceTabBar } from "./owner-finance-screen";

const STATUS: Record<string, { tone: PillTone; label: string }> = {
  requested: { tone: "neutral", label: "Awaiting approval" },
  approved: { tone: "progress", label: "Approved" },
  processing: { tone: "progress", label: "Processing" },
  completed: { tone: "done", label: "Completed" },
  failed: { tone: "refunded", label: "Failed" },
  rejected: { tone: "refunded", label: "Rejected" },
};

function payoutStatus(p: Payout) {
  return STATUS[p.status] ?? STATUS.requested;
}

function dateLabel(iso: string) {
  return new Date(iso).toLocaleDateString("en-NG", { day: "numeric", month: "short", year: "numeric" });
}

function RequestPayoutModal({
  open,
  onClose,
  accounts,
  balance,
  onRequested,
}: Readonly<{
  open: boolean;
  onClose: () => void;
  accounts: PayoutAccount[];
  balance: PayoutBalance | null;
  onRequested: () => void;
}>) {
  const { toast } = useToast();
  const [accountId, setAccountId] = useState("");
  const [amount, setAmount] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open) {
      setAccountId(accounts.find((a) => a.isDefault)?.id ?? accounts[0]?.id ?? "");
      setAmount("");
    }
  }, [open, accounts]);

  async function handleSubmit() {
    const amountMinor = Math.round(Number(amount) * 100);
    if (!accountId || !amountMinor || amountMinor <= 0) {
      toast("Choose an account and enter an amount.", "error");
      return;
    }
    setSubmitting(true);
    try {
      await apiClient.post(
        EP.OWNER_PAYOUTS,
        { accountId, amountMinor },
        { idempotencyKey: crypto.randomUUID() },
      );
      toast("Payout requested — it needs your approval next.", "success");
      onRequested();
      onClose();
    } catch (err) {
      toast(err instanceof ApiError ? resolveError(err).message : "Could not request the payout.", "error");
    } finally {
      setSubmitting(false);
    }
  }

  const verifiedAccounts = accounts.filter((a) => a.verified);

  return (
    <Modal open={open} onClose={onClose} title="Request a payout">
      <div className="flex flex-col gap-[16px]">
        <Show when={verifiedAccounts.length === 0}>
          <p className="text-[13px] leading-[18px] text-[var(--color-text-muted)]">
            Add and verify a payout account first, on the Payout accounts tab.
          </p>
        </Show>
        <Show when={verifiedAccounts.length > 0}>
          <div className="flex flex-col gap-[6px]">
            <label htmlFor="payout-account" className="text-[13px] font-medium text-[var(--color-text-primary)]">
              Payout account
            </label>
            <select
              id="payout-account"
              value={accountId}
              onChange={(e) => setAccountId(e.target.value)}
              className="w-full rounded-[10px] border border-[var(--color-border-subtle)] bg-[var(--color-panel-bg)] px-[14px] py-[11px] text-[14px] text-[var(--color-text-primary)] outline-none focus:border-[var(--color-brand-primary)]"
            >
              {verifiedAccounts.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.accountName} · {a.accountNumber}
                </option>
              ))}
            </select>
          </div>
          <div className="flex flex-col gap-[6px]">
            <label htmlFor="payout-amount" className="text-[13px] font-medium text-[var(--color-text-primary)]">
              Amount
            </label>
            <div className="flex items-center rounded-[10px] border border-[var(--color-border-subtle)] overflow-hidden focus-within:border-[var(--color-brand-primary)]">
              <span className="px-[14px] py-[11px] text-[14px] text-[var(--color-text-muted)] bg-[var(--color-page-bg)] border-r border-[var(--color-border-subtle)] shrink-0">
                ₦
              </span>
              <input
                id="payout-amount"
                type="text"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0.00"
                className="flex-1 px-[14px] py-[11px] bg-[var(--color-panel-bg)] text-[14px] text-[var(--color-text-primary)] outline-none"
              />
            </div>
            <Show when={!!balance}>
              <p className="text-[12px] text-[var(--color-text-muted)]">
                Available: {balance ? formatMoney(balance.available) : ""}
              </p>
            </Show>
          </div>
          <button
            type="button"
            onClick={handleSubmit}
            disabled={submitting}
            className="mt-[4px] px-[20px] py-[11px] rounded-pill bg-[var(--color-brand-primary)] text-[14px] font-medium text-white hover:opacity-90 transition-opacity disabled:opacity-40"
          >
            {submitting ? "Requesting…" : "Request payout"}
          </button>
        </Show>
      </div>
    </Modal>
  );
}

function PayoutDrawer({
  payout,
  onClose,
  onApproved,
  onRejected,
}: Readonly<{
  payout: Payout | null;
  onClose: () => void;
  onApproved: (id: string) => void;
  onRejected: (id: string) => void;
}>) {
  const { toast } = useToast();
  const [busy, setBusy] = useState(false);
  const st = payout ? payoutStatus(payout) : null;

  async function approve() {
    if (!payout) return;
    setBusy(true);
    try {
      await apiClient.post(EP.OWNER_PAYOUT_APPROVE(payout.id), {}, { idempotencyKey: crypto.randomUUID() });
      toast("Payout approved and queued for transfer", "success");
      onApproved(payout.id);
      onClose();
    } catch (err) {
      toast(err instanceof ApiError ? resolveError(err).message : "Could not approve the payout.", "error");
    } finally {
      setBusy(false);
    }
  }

  async function reject() {
    if (!payout) return;
    setBusy(true);
    try {
      await apiClient.post(
        EP.OWNER_PAYOUT_REJECT(payout.id),
        { reason: "Rejected by owner" },
        { idempotencyKey: crypto.randomUUID() },
      );
      toast("Payout rejected", "info");
      onRejected(payout.id);
      onClose();
    } catch (err) {
      toast(err instanceof ApiError ? resolveError(err).message : "Could not reject the payout.", "error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Drawer
      open={!!payout}
      onClose={onClose}
      title={payout ? `Payout` : ""}
      headerExtra={st ? <StatusPill tone={st.tone} label={st.label} /> : null}
      footer={
        payout?.status === "requested" ? (
          <>
            <GhostPill variant="outline" onClick={reject} className={busy ? "pointer-events-none opacity-40" : undefined}>
              Reject
            </GhostPill>
            <GhostPill variant="outline" onClick={approve} className={busy ? "pointer-events-none opacity-40" : undefined}>
              Approve
            </GhostPill>
          </>
        ) : undefined
      }
    >
      <Show when={!!payout}>
        {payout && (
          <>
            <div className="flex flex-col gap-[2px]">
              <p className="text-[13px] leading-[18px] text-[var(--color-text-muted)]">Amount</p>
              <p className="text-[30px] font-medium leading-[38px] tracking-[-0.6px] text-[var(--color-text-primary)]">
                {formatMoney(payout.amount)}
              </p>
            </div>
            <DetailLines
              lines={[
                ["Requested", dateLabel(payout.createdAt)],
                ["Completed", payout.completedAt ? dateLabel(payout.completedAt) : "—"],
                ["Provider reference", payout.providerRef ?? "—"],
                ...(payout.failureReason ? ([["Failure reason", payout.failureReason]] as [string, string][]) : []),
              ]}
            />
          </>
        )}
      </Show>
    </Drawer>
  );
}

const COLUMNS: Column<Payout>[] = [
  { key: "date", header: "Requested", width: "w-[140px]", render: (p) => dateLabel(p.createdAt) },
  {
    key: "amount",
    header: "Amount",
    width: "flex-1",
    align: "right",
    render: (p) => formatMoney(p.amount),
  },
  {
    key: "status",
    header: "Status",
    width: "w-[160px] pl-[12px]",
    render: (p) => <StatusPill tone={payoutStatus(p).tone} label={payoutStatus(p).label} />,
  },
];

/**
 * @figma-screen Owner · Finance · Payout requests
 * @figma-node   —
 * @figma-url    —
 * @figma-status no-design
 * @figma-verified 2026-12-18
 * @route /owner/payouts/requests  (+ /owner/payouts/requests/:payoutId deep-links the drawer)
 * @figma-note NET-NEW screen with no Figma node — built beyond the design in sprint 004 Stage D
 *   (NOTE-16). Lists/approves/rejects payout requests. Gap: code-without-design.
 */
export function OwnerPayoutRequestsScreen() {
  const { toast } = useToast();
  const navigate = useNavigate();
  const { payoutId } = useParams<{ payoutId?: string }>();
  const [payouts, setPayouts] = useState<Payout[]>([]);
  const [accounts, setAccounts] = useState<PayoutAccount[]>([]);
  const [balance, setBalance] = useState<PayoutBalance | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedId, setSelectedId] = useState<string | null>(payoutId ?? null);
  const [requestOpen, setRequestOpen] = useState(false);

  function openRow(id: string) {
    setSelectedId(id);
    navigate(ROUTES.OWNER.PAYOUT_DETAIL.absPath.replace(":payoutId", id));
  }

  function closeDrawer() {
    setSelectedId(null);
    navigate(ROUTES.OWNER.PAYOUT_REQUESTS.absPath);
  }

  async function loadAll() {
    setLoading(true);
    try {
      const [payoutsRes, accountsRes, balanceRes] = await Promise.all([
        apiClient.get<Payout[]>(EP.OWNER_PAYOUTS),
        apiClient.get<PayoutAccount[]>(EP.OWNER_PAYOUT_ACCOUNTS),
        apiClient.get<PayoutBalance>(EP.OWNER_PAYOUT_BALANCE),
      ]);
      setPayouts(payoutsRes ?? []);
      setAccounts(accountsRes ?? []);
      setBalance(balanceRes ?? null);
    } catch (err) {
      toast(err instanceof ApiError ? resolveError(err).message : "Could not load payouts.", "error");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function handleApproved(id: string) {
    setPayouts((prev) => prev.map((p) => (p.id === id ? { ...p, status: "approved" } : p)));
  }

  function handleRejected(id: string) {
    setPayouts((prev) => prev.map((p) => (p.id === id ? { ...p, status: "rejected" } : p)));
  }

  const selected = payouts.find((p) => p.id === selectedId) ?? null;

  const stats: Stat[] = balance
    ? [{ title: "Available to pay out", value: formatMoney(balance.available), sub: "Not yet withdrawn" }]
    : [];

  return (
    <OwnerShell pageTitle="Payout requests">
      <FinanceTabBar />
      <ReportPage>
        <PageHeader
          title="Payout requests"
          description="Move money from your Servd balance to your bank account. A request needs your own approval before it's sent."
          onExport={() => setRequestOpen(true)}
        />
        {loading ? (
          <p className="text-[14px] text-[var(--color-text-muted)]">Loading payouts…</p>
        ) : (
          <>
            <StatGrid stats={stats} />
            <div className="flex items-center justify-between">
              <h2 className="text-[16px] font-medium text-[var(--color-text-primary)]">Requests</h2>
              <button
                type="button"
                onClick={() => setRequestOpen(true)}
                className="px-[16px] py-[9px] rounded-pill bg-[var(--color-brand-primary)] text-[14px] font-medium text-white hover:opacity-90 transition-opacity"
              >
                + Request payout
              </button>
            </div>
            {payouts.length === 0 ? (
              <p className="py-[32px] text-center text-[14px] text-[var(--color-text-muted)]">
                No payouts requested yet.
              </p>
            ) : (
              <DataTable
                label="Payout requests"
                columns={COLUMNS}
                rows={payouts}
                rowKey={(p) => p.id}
                selectedKey={selectedId}
                onRowClick={(p) => openRow(p.id)}
                mobileRow={(p) => ({
                  title: formatMoney(p.amount),
                  meta: dateLabel(p.createdAt),
                  status: <StatusPill tone={payoutStatus(p).tone} label={payoutStatus(p).label} />,
                })}
              />
            )}
          </>
        )}
      </ReportPage>
      <PayoutDrawer payout={selected} onClose={closeDrawer} onApproved={handleApproved} onRejected={handleRejected} />
      <RequestPayoutModal
        open={requestOpen}
        onClose={() => setRequestOpen(false)}
        accounts={accounts}
        balance={balance}
        onRequested={() => void loadAll()}
      />
    </OwnerShell>
  );
}
