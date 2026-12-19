import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ROUTES } from "@shared/constants/routes";
import { cn } from "@shared/utils/cn";
import { useToast } from "@shared/context/toast-context";
import { ApiError } from "@shared/types/api-error";
import { resolveError } from "@shared/api/codes";
import {
  CheckboxBox,
  Field,
  FieldRow,
  FullScreenHeader,
  PillButton,
  SelectInput,
  T,
  TextInput,
} from "./settings/shared";
import { createStaff, roleDescription, useTeam } from "./settings/team-data";
import type { PermissionId } from "./settings/team-data";

/** The short permission list shown when inviting one person (Figma 208:61333). */
const GROUPS: { name: string; items: { id: PermissionId; label: string }[] }[] =
  [
    {
      name: "Orders",
      items: [
        { id: "take-orders", label: "Take orders for tables" },
        { id: "mark-served", label: "Mark orders as served" },
        { id: "cancel-orders", label: "Cancel orders" },
      ],
    },
    {
      name: "Payments",
      items: [
        { id: "collect-payments", label: "Collect cash at the table" },
        { id: "issue-refunds", label: "Issue refunds" },
      ],
    },
    {
      name: "Menus and reports",
      items: [
        { id: "sold-out", label: "Mark dishes sold out" },
        { id: "edit-menus", label: "Edit menus and prices" },
        { id: "view-reports", label: "View reports" },
      ],
    },
  ];

/** Keyed by role name (real role ids are UUIDs, not stable slugs). */
const HINTS: Record<string, string> = {
  Manager:
    "Managers can run every part of the restaurant except billing and payouts",
  Cashier: "Cashiers can take payments, print bills and issue small refunds",
  Kitchen:
    "Kitchen staff see tickets on the kitchen screen and mark dishes sold out",
  Waiter: "Waiters can take orders for tables and see when food is ready",
};

const newPasscode = () => String(Math.floor(1000 + Math.random() * 9000));

/** Staff · Invite (Figma 208:61276). Full-screen, outside the dashboard shell. */
/**
 * @figma-screen Owner · Settings · Invite staff
 * @figma-node   208:61276
 * @figma-url    https://www.figma.com/design/dsroCp3uKgv0ksHAbiB2en/Servd?node-id=208-61276
 * @figma-verified 2026-12-18
 * @route /owner/settings/staff/invite
 * @figma-note Invite-staff form. Role-dropdown-open sub-frame 2214:18716. Wired to real /owner/staff
 *   (NOTE-42); duplicate-email rejected server-side.
 */
export function OwnerSettingsInviteScreen() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { roles, loading: rolesLoading, refetch } = useTeam();
  const assignable = roles.filter((r) => r.kind !== "owner");

  const [roleId, setRoleId] = useState<string | null>(null);
  const role = roles.find((r) => r.id === roleId) ?? assignable[0] ?? null;
  const activePerms = role?.permissions ?? [];
  const [first, setFirst] = useState("");
  const [last, setLast] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [passcode, setPasscode] = useState(newPasscode);
  const [usePasscode, setUsePasscode] = useState(false);
  const [tried, setTried] = useState(false);
  const [sending, setSending] = useState(false);
  const [editingCode, setEditingCode] = useState<string | null>(null);

  const isKitchen = role?.name === "Kitchen";
  const emailOk = /^\S+@\S+\.\S+$/.test(email.trim());
  const nameOk = first.trim().length > 0;
  const valid = nameOk && emailOk && role != null;
  const back = () => navigate(ROUTES.OWNER.SETTINGS_STAFF.absPath);

  function chooseRole(id: string) {
    setRoleId(id);
  }

  async function send() {
    setTried(true);
    if (!valid || !role || sending) return;
    const name = `${first.trim()} ${last.trim()}`.trim();
    setSending(true);
    try {
      await createStaff({
        name,
        email: email.trim(),
        phone: phone.trim() || undefined,
        roleId: role.id,
        pin: usePasscode ? passcode : undefined,
      });
      await refetch();
      toast(`Invite sent to ${name}`, "success");
      back();
    } catch (err) {
      toast(err instanceof ApiError ? resolveError(err).message : "Could not send the invite.", "error");
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="min-h-dvh bg-[var(--color-panel-bg)]">
      <FullScreenHeader
        crumb="Staff · Invite"
        onClose={back}
        closeLabel="Close and go back to staff"
      >
        <PillButton variant="primary" onClick={send} disabled={sending || rolesLoading}>
          {sending ? "Sending…" : "Send invite"}
        </PillButton>
      </FullScreenHeader>

      <main className="mx-auto flex w-full max-w-[728px] flex-col gap-[28px] px-[24px] pb-[96px] pt-[48px]">
        <h1 className="text-[34px] font-medium leading-[42px] tracking-[-0.85px] text-[var(--color-text-primary)]">
          Invite staff member
        </h1>

        <Field
          label="Role"
          htmlFor="inv-role"
          hint={role ? (HINTS[role.name] ?? roleDescription(role) ?? undefined) : undefined}
        >
          <SelectInput
            id="inv-role"
            value={role?.id ?? ""}
            onChange={(e) => chooseRole(e.target.value)}
          >
            {assignable.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name}
              </option>
            ))}
          </SelectInput>
        </Field>

        <hr className="border-[var(--color-border-subtle)]" />

        <section className="flex flex-col gap-[16px]">
          <h2 className={T.title}>Staff details</h2>
          <p className={T.small}>
            Staff sign in with a one-time code sent to their email, so an email address is
            required for everyone.
          </p>
          <FieldRow>
            <Field label="First name" htmlFor="inv-first">
              <TextInput
                id="inv-first"
                autoFocus
                value={first}
                onChange={(e) => setFirst(e.target.value)}
                aria-invalid={tried && !nameOk}
                className={cn(
                  tried && !nameOk && "border-[var(--color-text-danger)]",
                )}
              />
              {tried && !nameOk ? (
                <p className="text-[13px] leading-[18px] text-[var(--color-text-danger)]">
                  Enter their first name
                </p>
              ) : null}
            </Field>
            <Field label="Last name" htmlFor="inv-last">
              <TextInput
                id="inv-last"
                value={last}
                onChange={(e) => setLast(e.target.value)}
              />
            </Field>
          </FieldRow>
          <FieldRow>
            <Field
              label="Email address"
              htmlFor="inv-email"
            >
              <TextInput
                id="inv-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                aria-invalid={tried && !valid && nameOk}
                className={cn(
                  tried &&
                    nameOk &&
                    !valid &&
                    "border-[var(--color-text-danger)]",
                )}
              />
              {tried && nameOk && !valid ? (
                <p className="text-[13px] leading-[18px] text-[var(--color-text-danger)]">
                  Enter a valid email address
                </p>
              ) : null}
            </Field>
            <Field label="Phone number" optional htmlFor="inv-phone">
              <TextInput
                id="inv-phone"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
              />
            </Field>
          </FieldRow>
        </section>

        <hr className="border-[var(--color-border-subtle)]" />

        <section className="flex flex-col gap-[14px]">
          <div className="flex items-center gap-[10px]">
            <div className="flex min-w-0 flex-1 flex-col gap-[4px]">
              <h2 className={T.title}>Permissions</h2>
              <p className={T.small}>
                {role ? `Set by the ${role.name} role.` : ""} Permissions are per-role, not per
                person — to give this one person something different, create a custom role
                first (see flagged.md FLAG-31).
              </p>
            </div>
          </div>
          <div className="grid grid-cols-1 gap-[12px] sm:grid-cols-3">
            {GROUPS.map((g) => (
              <fieldset
                key={g.name}
                disabled
                className="flex flex-col gap-[12px] rounded-[12px] border border-[var(--color-border-subtle)] bg-[var(--color-panel-bg)] p-[14px]"
              >
                <legend className="sr-only">{g.name}</legend>
                <p className={T.label} aria-hidden="true">
                  {g.name}
                </p>
                {g.items.map((it) => {
                  const on = activePerms.includes(it.id);
                  return (
                    <label
                      key={it.id}
                      className="flex items-start gap-[10px] opacity-70"
                    >
                      <input
                        type="checkbox"
                        className="peer sr-only"
                        checked={on}
                        readOnly
                      />
                      <span className="mt-[1px] rounded-[5px] peer-focus-visible:ring-2 peer-focus-visible:ring-[var(--color-border-focus)] peer-focus-visible:ring-offset-2">
                        <CheckboxBox checked={on} />
                      </span>
                      <span className={T.body}>{it.label}</span>
                    </label>
                  );
                })}
              </fieldset>
            ))}
          </div>
        </section>

        <hr className="border-[var(--color-border-subtle)]" />
        <section className="flex flex-col gap-[12px]">
          <label className="flex cursor-pointer items-start gap-[10px]">
            <input
              type="checkbox"
              className="peer sr-only"
              checked={usePasscode}
              onChange={(e) => setUsePasscode(e.target.checked)}
            />
            <span className="mt-[1px] rounded-[5px] peer-focus-visible:ring-2 peer-focus-visible:ring-[var(--color-border-focus)] peer-focus-visible:ring-offset-2">
              <CheckboxBox checked={usePasscode} />
            </span>
            <span className="flex flex-col gap-[2px]">
              <span className={T.body}>Also set a shared-device passcode</span>
              <span className={T.small}>
                {isKitchen
                  ? "Handy for a shared kitchen screen. Doesn't replace their email sign-in."
                  : "For signing in on a shared register or screen. Doesn't replace their email sign-in."}
              </span>
            </span>
          </label>
          {usePasscode ? (
            <div className="flex w-full flex-wrap items-center gap-[8px] rounded-[14px] bg-[#14171c] p-[10px] shadow-[0px_8px_10px_0px_#00000029]">
                {editingCode !== null ? (
                  <input
                    autoFocus
                    aria-label="New passcode"
                    inputMode="numeric"
                    maxLength={4}
                    value={editingCode}
                    onChange={(e) =>
                      setEditingCode(e.target.value.replace(/\D/g, ""))
                    }
                    className="h-[52px] w-[216px] rounded-[8px] bg-[#292b33] px-[16px] text-[24px] font-medium leading-[38px] tracking-[0.5em] text-white outline-none focus:ring-2 focus:ring-white/40"
                  />
                ) : (
                  passcode.split("").map((d, i) => (
                    <span
                      key={i}
                      className="flex h-[52px] w-[48px] items-center justify-center rounded-[8px] bg-[#292b33] text-[24px] font-medium leading-[38px] tracking-[-0.48px] text-white"
                    >
                      {d}
                    </span>
                  ))
                )}
                <span className="flex-1" />
                {[
                  {
                    label: "Copy",
                    onClick: () => {
                      void navigator.clipboard?.writeText(passcode);
                      toast("Passcode copied", "success");
                    },
                  },
                  editingCode !== null
                    ? {
                        label: "Save",
                        onClick: () => {
                          if (editingCode.length !== 4)
                            return toast("Passcodes are 4 digits", "error");
                          setPasscode(editingCode);
                          setEditingCode(null);
                        },
                      }
                    : {
                        label: "Edit",
                        onClick: () => setEditingCode(passcode),
                      },
                  {
                    label: "Regenerate",
                    onClick: () => {
                      setEditingCode(null);
                      setPasscode(newPasscode());
                    },
                  },
                ].map((b) => (
                  <button
                    key={b.label}
                    type="button"
                    onClick={b.onClick}
                    className="rounded-full bg-[#292b33] px-[14px] py-[10px] text-[14px] font-medium leading-[20px] tracking-[-0.056px] text-white hover:bg-[#383b45]"
                  >
                    {b.label}
                  </button>
                ))}
              </div>
          ) : null}
        </section>
      </main>
    </div>
  );
}
