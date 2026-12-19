import { useEffect, useState } from "react";
import { useToast } from "@shared/context/toast-context";
import { useAuth } from "@shared/context/auth-context";
import { apiClient } from "@shared/services/api-client";
import { EP } from "@shared/constants/endpoints";
import { ApiError } from "@shared/types/api-error";
import { resolveError } from "@shared/api/codes";
import signUpMock from "@features/auth/mocks/sign-up.json";
import type { BranchView, BusinessView, ProfileInput } from "../../types/settings";
import {
  Field,
  FieldRow,
  FormActions,
  SelectInput,
  Section,
  T,
  TextInput,
} from "./shared";

// @figma-node 208:56622 — Owner · Settings · Profile (tab on /owner/settings). Diverges: narrower than
//   Figma (name/type/timezone only; legalName/email/phone/cac/tin/logo have no backend field — NOTE-21).
export function ProfileTab() {
  const { toast } = useToast();
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [branch, setBranch] = useState<BranchView | null>(null);
  const [form, setForm] = useState<ProfileInput>({ name: "", type: null, timezone: "Africa/Lagos" });
  const [saved, setSaved] = useState<ProfileInput>(form);

  useEffect(() => {
    (async () => {
      try {
        const [business, branches] = await Promise.all([
          apiClient.get<BusinessView>(EP.OWNER_BUSINESS_PROFILE),
          apiClient.get<BranchView[]>(EP.OWNER_BUSINESS_BRANCHES),
        ]);
        const next = { name: business.name, type: business.type, timezone: business.timezone };
        setForm(next);
        setSaved(next);
        setBranch(branches?.find((b) => b.isDefault) ?? branches?.[0] ?? null);
      } catch (err) {
        toast(err instanceof ApiError ? resolveError(err).message : "Could not load the business profile.", "error");
      } finally {
        setLoading(false);
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const set = (key: keyof ProfileInput) => (e: { target: { value: string } }) =>
    setForm((f) => ({ ...f, [key]: e.target.value }));

  async function save() {
    try {
      const business = await apiClient.patch<BusinessView>(EP.OWNER_BUSINESS_PROFILE, form);
      const next = { name: business.name, type: business.type, timezone: business.timezone };
      setForm(next);
      setSaved(next);
      toast("Profile saved", "success");
    } catch (err) {
      toast(err instanceof ApiError ? resolveError(err).message : "Could not save the profile.", "error");
    }
  }

  const initial = form.name.trim().replace(/^the\s+/i, "").charAt(0).toUpperCase() || "P";

  if (loading) {
    return <p className="py-[48px] text-center text-[14px] text-[var(--color-text-muted)]">Loading profile…</p>;
  }

  return (
    <div className="flex flex-col">
      <Section
        title="Restaurant logo"
        description="Not available yet — logo upload isn't built on the backend yet (see notice.md)."
      >
        <div className="flex items-center gap-[16px]">
          <div className="flex size-[64px] shrink-0 items-center justify-center overflow-hidden rounded-[14px] bg-[var(--color-brand-primary)]">
            <span className="text-[30px] font-medium leading-[38px] text-white">{initial}</span>
          </div>
        </div>
      </Section>

      <Section
        title="Business details"
        description="This is how your restaurant appears to guests and on receipts."
      >
        <Field label="Restaurant name" htmlFor="p-name">
          <TextInput id="p-name" value={form.name} onChange={set("name")} />
        </Field>
        <Field label="Restaurant type" htmlFor="p-type">
          <SelectInput id="p-type" value={form.type ?? ""} onChange={set("type")}>
            <option value="">Not set</option>
            {signUpMock.restaurantTypes.map((t) => (
              <option key={t} value={t}>{t}</option>
            ))}
          </SelectInput>
        </Field>
      </Section>

      <Section
        title="Main branch address"
        description="Read-only here — edit it from Tables & QR's branch settings."
      >
        <Field label="Address" htmlFor="p-address">
          <TextInput id="p-address" value={branch?.address ?? "Not set"} disabled />
        </Field>
        <FieldRow>
          <Field label="State" htmlFor="p-state">
            <TextInput id="p-state" value={branch?.state ?? "Not set"} disabled />
          </Field>
          <Field label="LGA" htmlFor="p-lga">
            <TextInput id="p-lga" value={branch?.lga ?? "Not set"} disabled />
          </Field>
        </FieldRow>
      </Section>

      <Section title="Region" description="Used for prices, reports and order times.">
        <Field label="Time zone" htmlFor="p-tz">
          <SelectInput id="p-tz" value={form.timezone} onChange={set("timezone")}>
            <option value="Africa/Lagos">West Africa Time · Lagos</option>
            <option value="Africa/Accra">Greenwich Mean Time · Accra</option>
            <option value="Europe/London">British Time · London</option>
          </SelectInput>
        </Field>
        <p className={T.small}>
          Currency isn't editable here — it's fixed for the business at signup.
        </p>
      </Section>

      <Section title="Your account" description="The owner account can manage billing and staff.">
        <div className="flex h-[100px] items-center gap-[12px] rounded-[12px] border border-[var(--color-border-subtle)] bg-[var(--color-panel-bg)] p-[16px]">
          <span className="flex size-[28px] shrink-0 items-center justify-center rounded-full bg-[#ece6fb] text-[13px] leading-[18px] text-[#5b3fb0]">
            {(user?.name ?? "").split(" ").map((p) => p[0]).join("").slice(0, 2).toUpperCase() || "A"}
          </span>
          <div className="flex min-w-0 flex-1 flex-col gap-[2px]">
            <p className={T.label}>{user?.name ?? "—"}</p>
            <p className={T.small}>Owner · {user?.email ?? "—"}</p>
          </div>
        </div>
      </Section>

      <FormActions onCancel={() => setForm(saved)} onSave={save} />
    </div>
  );
}
