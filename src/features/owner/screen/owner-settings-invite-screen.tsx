import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ROUTES } from "@shared/constants/routes";
import { cn } from "@shared/utils/cn";
import { useToast } from "@shared/context/toast-context";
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
import { team, useTeam } from "./settings/team-data";
import type { AvatarTone, PermissionId } from "./settings/team-data";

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

const HINTS: Record<string, string> = {
  manager:
    "Managers can run every part of the restaurant except billing and payouts",
  cashier: "Cashiers can take payments, print bills and issue small refunds",
  kitchen:
    "Kitchen staff see tickets on the kitchen screen and mark dishes sold out",
  waiter: "Waiters can take orders for tables and see when food is ready",
};

const TONES: AvatarTone[] = ["green", "pink", "blue", "amber", "purple"];
const newPasscode = () => String(Math.floor(1000 + Math.random() * 9000));

/** Staff · Invite (Figma 208:61276). Full-screen, outside the dashboard shell. */
export function OwnerSettingsInviteScreen() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { roles, staff } = useTeam();
  const assignable = roles.filter((r) => r.kind !== "owner");

  const [roleId, setRoleId] = useState("waiter");
  const role = roles.find((r) => r.id === roleId)!;
  const [perms, setPerms] = useState<PermissionId[]>(role.permissions);
  const [first, setFirst] = useState("");
  const [last, setLast] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [passcode, setPasscode] = useState(newPasscode);
  const [tried, setTried] = useState(false);
  const [editingCode, setEditingCode] = useState<string | null>(null);

  const isKitchen = roleId === "kitchen";
  const emailOk = /^\S+@\S+\.\S+$/.test(email.trim());
  const nameOk = first.trim().length > 0;
  const valid = nameOk && (emailOk || (isKitchen && email.trim() === ""));
  const back = () => navigate(ROUTES.OWNER.SETTINGS_STAFF.absPath);

  function chooseRole(id: string) {
    setRoleId(id);
    setPerms(roles.find((r) => r.id === id)!.permissions);
  }

  function send() {
    setTried(true);
    if (!valid) return;
    const name = `${first.trim()} ${last.trim()}`.trim();
    const passcodeOnly = isKitchen && !emailOk;
    team.addStaff({
      id: `s${Date.now()}`,
      name,
      contact: passcodeOnly ? "Passcode only" : email.trim(),
      roleId,
      branch: "Lekki Phase 1",
      status: passcodeOnly ? "active" : "invited",
      lastActive: passcodeOnly ? "Not yet" : "Sent just now",
      tone: TONES[staff.length % TONES.length]!,
    });
    toast(
      passcodeOnly
        ? `${name} added here as a preview. Staff accounts don't persist yet (see notice.md)`
        : `Invite shown as a preview here. Staff accounts don't persist yet (see notice.md)`,
      "info",
    );
    back();
  }

  return (
    <div className="min-h-dvh bg-[var(--color-panel-bg)]">
      <FullScreenHeader
        crumb="Staff · Invite"
        onClose={back}
        closeLabel="Close and go back to staff"
      >
        <PillButton variant="primary" onClick={send}>
          {isKitchen && !emailOk ? "Add staff" : "Send invite"}
        </PillButton>
      </FullScreenHeader>

      <main className="mx-auto flex w-full max-w-[728px] flex-col gap-[28px] px-[24px] pb-[96px] pt-[48px]">
        <h1 className="text-[34px] font-medium leading-[42px] tracking-[-0.85px] text-[var(--color-text-primary)]">
          Invite staff member
        </h1>

        <Field
          label="Role"
          htmlFor="inv-role"
          hint={HINTS[roleId] ?? role.description}
        >
          <SelectInput
            id="inv-role"
            value={roleId}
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
            We’ll email them a link to set up their account. Kitchen staff can
            skip email and use a passcode only.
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
              optional={isKitchen}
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
                Set by the {role.name} role. Change anything just for this
                person.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setPerms(role.permissions)}
              className="shrink-0 text-[14px] font-medium leading-[20px] tracking-[-0.056px] text-[var(--color-brand-primary)] hover:underline"
            >
              Reset to role
            </button>
          </div>
          <div className="grid grid-cols-1 gap-[12px] sm:grid-cols-3">
            {GROUPS.map((g) => (
              <fieldset
                key={g.name}
                className="flex flex-col gap-[12px] rounded-[12px] border border-[var(--color-border-subtle)] bg-[var(--color-panel-bg)] p-[14px]"
              >
                <legend className="sr-only">{g.name}</legend>
                <p className={T.label} aria-hidden="true">
                  {g.name}
                </p>
                {g.items.map((it) => {
                  const on = perms.includes(it.id);
                  return (
                    <label
                      key={it.id}
                      className="flex cursor-pointer items-start gap-[10px]"
                    >
                      <input
                        type="checkbox"
                        className="peer sr-only"
                        checked={on}
                        onChange={() =>
                          setPerms((p) =>
                            on ? p.filter((x) => x !== it.id) : [...p, it.id],
                          )
                        }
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

        {isKitchen ? (
          <>
            <hr className="border-[var(--color-border-subtle)]" />
            <section className="flex flex-col gap-[12px]">
              <h2 className={T.title}>Staff passcode</h2>
              <p className={T.small}>
                Used to sign in on the register and kitchen screen. Share it
                with them privately. You can change it any time.
              </p>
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
            </section>
          </>
        ) : null}
      </main>
    </div>
  );
}
