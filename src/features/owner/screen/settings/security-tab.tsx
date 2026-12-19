import { useState } from "react";
import { cn } from "@shared/utils/cn";
import { useToast } from "@shared/context/toast-context";
import {
  Dialog,
  Field,
  FieldRow,
  PillButton,
  Section,
  T,
  TextInput,
  ToggleCard,
  ToggleRow,
} from "./shared";

const DEVICES = [
  {
    id: "d1",
    name: "MacBook Pro · Chrome",
    meta: "Lagos · Adaeze Okafor · This device",
    current: true,
  },
  {
    id: "d2",
    name: "iPhone 15 · Servd app",
    meta: "Lagos · Adaeze Okafor · 2 hours ago",
  },
  {
    id: "d3",
    name: "Kitchen screen · Samsung Tab A9",
    meta: "Lekki Phase 1 · Shared device · Active now",
  },
  {
    id: "d4",
    name: "Windows PC · Edge",
    meta: "Abuja · Tunde Bakare · 3 days ago",
  },
];

const BACKUP_CODES = [
  "4821-9930",
  "1174-5206",
  "6039-8812",
  "7750-3164",
  "2287-4419",
  "9046-1753",
];

// @figma-node 208:61409 — Owner · Settings · Security (tab on /owner/settings/security).
export function SecurityTab() {
  const { toast } = useToast();
  const [pw, setPw] = useState({
    current: "••••••••••",
    next: "",
    confirm: "",
  });
  const [pwTried, setPwTried] = useState(false);
  const [toggles, setToggles] = useState({
    app: true,
    sms: false,
    approval: true,
    lock: true,
    alerts: true,
  });
  const [devices, setDevices] = useState(DEVICES);
  const [codesOpen, setCodesOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [confirmName, setConfirmName] = useState("");

  const pwError =
    pw.next.length < 8
      ? "Use at least 8 characters"
      : pw.next !== pw.confirm
        ? "The passwords don’t match"
        : null;
  const set = (k: keyof typeof toggles) => (v: boolean) =>
    setToggles((t) => ({ ...t, [k]: v }));

  return (
    <div className="flex flex-col">
      <Section title="Password" description="Last changed 4 months ago.">
        <Field label="Current password" htmlFor="sec-current">
          <TextInput
            id="sec-current"
            type="password"
            autoComplete="current-password"
            value={pw.current}
            onChange={(e) => setPw((p) => ({ ...p, current: e.target.value }))}
          />
        </Field>
        <FieldRow>
          <Field label="New password" htmlFor="sec-new">
            <TextInput
              id="sec-new"
              type="password"
              autoComplete="new-password"
              placeholder="At least 8 characters"
              value={pw.next}
              onChange={(e) => setPw((p) => ({ ...p, next: e.target.value }))}
            />
          </Field>
          <Field label="Confirm new password" htmlFor="sec-confirm">
            <TextInput
              id="sec-confirm"
              type="password"
              autoComplete="new-password"
              placeholder="Type it again"
              value={pw.confirm}
              onChange={(e) =>
                setPw((p) => ({ ...p, confirm: e.target.value }))
              }
            />
          </Field>
        </FieldRow>
        {pwTried && pwError ? (
          <p
            role="alert"
            className="text-[13px] leading-[18px] text-[var(--color-text-danger)]"
          >
            {pwError}
          </p>
        ) : null}
        <div>
          <PillButton
            variant="primary"
            onClick={() => {
              setPwTried(true);
              if (pwError) return;
              setPw({ current: "••••••••••", next: "", confirm: "" });
              setPwTried(false);
              toast("Password updated", "success");
            }}
          >
            Update password
          </PillButton>
        </div>
      </Section>

      <Section
        title="Two-step verification"
        description="Ask for a code from your phone when you sign in on a new device."
      >
        <ToggleCard>
          <ToggleRow
            title="Authenticator app"
            description={
              toggles.app
                ? "Turned on 3 Mar 2026 · Google Authenticator"
                : "Use an app like Google Authenticator"
            }
            checked={toggles.app}
            onCheckedChange={set("app")}
            extra={
              toggles.app ? (
                <PillButton onClick={() => setCodesOpen(true)}>
                  Backup codes
                </PillButton>
              ) : null
            }
          />
          <ToggleRow
            title="Text message backup"
            description="Codes sent to +234 803 ••• 7781"
            checked={toggles.sms}
            onCheckedChange={set("sms")}
          />
        </ToggleCard>
      </Section>

      <Section
        title="Staff and register"
        description="Rules for staff who sign in with a passcode."
      >
        <ToggleCard>
          <ToggleRow
            title="Manager approval for refunds"
            description="A manager enters their passcode to approve any refund"
            checked={toggles.approval}
            onCheckedChange={set("approval")}
          />
          <ToggleRow
            title="Lock register when idle"
            description="Locks after 5 minutes without activity"
            checked={toggles.lock}
            onCheckedChange={set("lock")}
          />
          <ToggleRow
            title="New device alerts"
            description="Email the owner when a staff passcode is used on a new device"
            checked={toggles.alerts}
            onCheckedChange={set("alerts")}
          />
        </ToggleCard>
      </Section>

      <Section
        title="Signed-in devices"
        description="Sign out of anything you don’t recognise."
      >
        <div className="flex w-full flex-col overflow-hidden rounded-[12px] border border-[var(--color-border-subtle)] bg-[var(--color-panel-bg)] [&>*+*]:border-t [&>*+*]:border-[var(--color-border-subtle)]">
          {devices.map((d) => (
            <div
              key={d.id}
              className="flex w-full items-center gap-[12px] px-[16px] py-[14px]"
            >
              <div className="flex min-w-0 flex-1 flex-col gap-[2px]">
                <p className={cn(T.label, "truncate")}>{d.name}</p>
                <p className={cn(T.small, "truncate")}>{d.meta}</p>
              </div>
              {d.current ? (
                <span className="shrink-0 rounded-[6px] bg-[var(--color-badge-bg)] px-[7px] py-[2px] text-[13px] leading-[18px] tracking-[-0.026px] text-[var(--color-brand-primary)]">
                  This device
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setDevices((list) => list.filter((x) => x.id !== d.id));
                    toast(`Signed out of ${d.name}`, "info");
                  }}
                  className="shrink-0 text-[14px] font-medium leading-[20px] tracking-[-0.056px] text-[var(--color-text-danger)] hover:underline"
                >
                  Sign out
                </button>
              )}
            </div>
          ))}
        </div>
        <div>
          <PillButton
            disabled={devices.length === 1}
            onClick={() => {
              setDevices((list) => list.filter((d) => d.current));
              toast("Signed out of all other devices", "info");
            }}
          >
            Sign out of all other devices
          </PillButton>
        </div>
      </Section>

      <Section
        title="Delete restaurant"
        description="Permanently removes your menus, staff, QR codes and sales history. This can’t be undone."
      >
        <div>
          <button
            type="button"
            onClick={() => setDeleteOpen(true)}
            className="rounded-full border border-[var(--color-text-danger)] px-[14px] py-[9px] text-[14px] font-medium leading-[20px] tracking-[-0.056px] text-[var(--color-text-danger)] hover:bg-[#fbe1ec]"
          >
            Delete restaurant account
          </button>
        </div>
      </Section>

      <Dialog
        open={codesOpen}
        title="Backup codes"
        onClose={() => setCodesOpen(false)}
        width={440}
        footer={
          <>
            <PillButton
              onClick={() => {
                void navigator.clipboard?.writeText(BACKUP_CODES.join("\n"));
                toast("Backup codes copied", "success");
              }}
            >
              Copy codes
            </PillButton>
            <PillButton variant="primary" onClick={() => setCodesOpen(false)}>
              Done
            </PillButton>
          </>
        }
      >
        <p className={T.bodyMuted}>
          Use one of these if you lose your phone. Each code works once. Keep
          them somewhere safe.
        </p>
        <div className="grid grid-cols-2 gap-[8px] rounded-[10px] bg-[var(--color-page-bg)] p-[14px]">
          {BACKUP_CODES.map((c) => (
            <span
              key={c}
              className="text-[15px] leading-[20px] tracking-[0.04em] text-[var(--color-text-primary)] [font-variant-numeric:tabular-nums]"
            >
              {c}
            </span>
          ))}
        </div>
      </Dialog>

      <Dialog
        open={deleteOpen}
        title="Delete The Peppersoup Villa?"
        onClose={() => {
          setDeleteOpen(false);
          setConfirmName("");
        }}
        footer={
          <>
            <PillButton
              onClick={() => {
                setDeleteOpen(false);
                setConfirmName("");
              }}
            >
              Keep my restaurant
            </PillButton>
            <PillButton
              variant="danger"
              disabled={confirmName.trim() !== "The Peppersoup Villa"}
              onClick={() => {
                setDeleteOpen(false);
                setConfirmName("");
                toast(
                  "Deletion requested. We’ll email you to confirm within 24 hours",
                  "info",
                );
              }}
            >
              Delete restaurant
            </PillButton>
          </>
        }
      >
        <p className={T.bodyMuted}>
          This removes all 3 branches, 18 staff accounts, your menus, QR codes
          and sales history. Guests won’t be able to order from your tables.
          This can’t be undone.
        </p>
        <Field
          label="Type The Peppersoup Villa to confirm"
          htmlFor="sec-delete"
        >
          <TextInput
            id="sec-delete"
            value={confirmName}
            onChange={(e) => setConfirmName(e.target.value)}
            autoComplete="off"
          />
        </Field>
      </Dialog>
    </div>
  );
}
