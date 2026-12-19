import { useEffect, useState } from "react";
import { cn } from "@shared/utils/cn";
import { useTheme } from "@shared/context/theme-context";
import { useToast } from "@shared/context/toast-context";
import { apiClient } from "@shared/services/api-client";
import { EP } from "@shared/constants/endpoints";
import { ApiError } from "@shared/types/api-error";
import { resolveError } from "@shared/api/codes";
import type { SettingsView } from "../../types/settings";
import modeLight from "@ui/assets/settings/mode-light.svg";
import modeSystem from "@ui/assets/settings/mode-system.svg";
import modeDark from "@ui/assets/settings/mode-dark.svg";
import {
  CheckboxBox,
  Field,
  FormActions,
  InlineSelect,
  RadioDot,
  Section,
  T,
  TextInput,
  ToggleCard,
  ToggleRow,
} from "./shared";

type Mode = "light" | "system" | "dark";

const MODES: { id: Mode; label: string; img: string }[] = [
  { id: "light", label: "Light mode", img: modeLight },
  { id: "system", label: "System mode", img: modeSystem },
  { id: "dark", label: "Dark mode", img: modeDark },
];

const TIPS = [5, 10, 15];

const INITIAL = {
  sound: true,
  soundName: "Bell",
  repeat: true,
  flagLate: true,
  lateAfter: "25",
  autoAccept: false,
  printTicket: true,
  prepTime: "20 mins",
  showPrep: true,
  tips: true,
  defaultTip: 10,
  showSoldOut: true,
  emails: { daily: true, weekly: true, payouts: true, news: false },
};

type Prefs = typeof INITIAL;

const EMAILS: {
  key: keyof Prefs["emails"];
  title: string;
  description?: string;
}[] = [
  {
    key: "daily",
    title: "Daily sales summary",
    description: "Every morning at 7am",
  },
  {
    key: "weekly",
    title: "Weekly report",
    description: "Mondays, with best and lowest sellers",
  },
  {
    key: "payouts",
    title: "Payouts",
    description: "When money is sent to your bank",
  },
  { key: "news", title: "Product news from Servd" },
];

// @figma-node 208:57348 — Owner · Settings · Preferences (tab on /owner/settings/preferences). Email-
//   notification toggles save but drive no real emails yet (NOTE-21).
export function PreferencesTab() {
  const { toast } = useToast();
  const { theme, toggleTheme } = useTheme();
  const [mode, setMode] = useState<Mode>(
    () => (localStorage.getItem("servd-theme-mode") as Mode) ?? theme,
  );
  const [prefs, setPrefs] = useState<Prefs>(INITIAL);
  const [saved, setSaved] = useState<Prefs>(INITIAL);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const res = await apiClient.get<SettingsView>(EP.OWNER_BUSINESS_SETTINGS);
        // Settings is an opaque blob this app owns the shape of — a brand-new business has no
        // keys saved yet (an empty `{}`), so merge over INITIAL rather than replacing it outright,
        // or a first-ever load would wipe every toggle back to defaults with nothing to show.
        const merged = { ...INITIAL, ...(res.settings as Partial<Prefs>) };
        setPrefs(merged);
        setSaved(merged);
      } catch (err) {
        toast(err instanceof ApiError ? resolveError(err).message : "Could not load preferences.", "error");
      } finally {
        setLoading(false);
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const set = <K extends keyof Prefs>(key: K, value: Prefs[K]) =>
    setPrefs((p) => ({ ...p, [key]: value }));

  async function save() {
    try {
      const res = await apiClient.put<SettingsView>(EP.OWNER_BUSINESS_SETTINGS, prefs);
      const merged = { ...INITIAL, ...(res.settings as Partial<Prefs>) };
      setPrefs(merged);
      setSaved(merged);
      toast("Preferences saved", "success");
    } catch (err) {
      toast(err instanceof ApiError ? resolveError(err).message : "Could not save preferences.", "error");
    }
  }

  function chooseMode(next: Mode) {
    setMode(next);
    localStorage.setItem("servd-theme-mode", next);
    const resolved =
      next === "system"
        ? window.matchMedia("(prefers-color-scheme: dark)").matches
          ? "dark"
          : "light"
        : next;
    if (resolved !== theme) toggleTheme();
  }

  if (loading) {
    return <p className="py-[48px] text-center text-[14px] text-[var(--color-text-muted)]">Loading preferences…</p>;
  }

  return (
    <div className="flex flex-col">
      <Section
        title="Appearance"
        description="Choose how the dashboard looks on this device."
      >
        <div
          role="radiogroup"
          aria-label="Appearance"
          className="flex w-full flex-col gap-[12px] sm:flex-row"
        >
          {MODES.map((m) => {
            const active = mode === m.id;
            return (
              <button
                key={m.id}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => chooseMode(m.id)}
                className={cn(
                  "flex min-w-0 flex-1 flex-col overflow-hidden rounded-[10px] bg-[var(--color-page-bg)] text-left",
                  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-border-focus)] focus-visible:ring-offset-2",
                  active
                    ? "border-[1.5px] border-[var(--color-brand-primary)]"
                    : "border border-[var(--color-border-subtle)] hover:border-[var(--color-border-strong)]",
                )}
              >
                <span className="relative block h-[110px] w-full overflow-hidden bg-[#ededf0]">
                  <img
                    src={m.img}
                    alt=""
                    className="absolute left-[14px] top-[18px] h-[92px] w-[190px] max-w-none"
                  />
                </span>
                <span className="flex w-full items-center gap-[8px] bg-[var(--color-panel-bg)] px-[12px] py-[10px]">
                  <RadioDot checked={active} />
                  <span className={T.body}>{m.label}</span>
                </span>
              </button>
            );
          })}
        </div>
      </Section>

      <Section
        title="Order alerts"
        description="How the dashboard and kitchen screen tell you about new orders."
      >
        <ToggleCard>
          <ToggleRow
            title="Play a sound for new orders"
            description="Plays on this device and the kitchen screen"
            checked={prefs.sound}
            onCheckedChange={(v) => set("sound", v)}
            extra={
              <InlineSelect
                aria-label="Alert sound"
                value={prefs.soundName}
                onChange={(e) => set("soundName", e.target.value)}
                disabled={!prefs.sound}
              >
                <option>Bell</option>
                <option>Chime</option>
                <option>Ding</option>
              </InlineSelect>
            }
          />
          <ToggleRow
            title="Repeat until someone accepts"
            description="Rings every 30 seconds while an order is waiting"
            checked={prefs.repeat}
            onCheckedChange={(v) => set("repeat", v)}
          />
          <ToggleRow
            title="Flag orders running late"
            description="Orders turn red on the kitchen screen"
            checked={prefs.flagLate}
            onCheckedChange={(v) => set("flagLate", v)}
            extra={
              <InlineSelect
                aria-label="Flag orders after"
                value={prefs.lateAfter}
                onChange={(e) => set("lateAfter", e.target.value)}
                disabled={!prefs.flagLate}
              >
                {["15", "20", "25", "30", "45"].map((m) => (
                  <option key={m} value={m}>
                    After {m} mins
                  </option>
                ))}
              </InlineSelect>
            }
          />
        </ToggleCard>
      </Section>

      <Section
        title="Kitchen"
        description="Control how orders reach the kitchen."
      >
        <ToggleCard>
          <ToggleRow
            title="Accept orders automatically"
            description="When off, staff tap Start preparing to accept each order"
            checked={prefs.autoAccept}
            onCheckedChange={(v) => set("autoAccept", v)}
          />
          <ToggleRow
            title="Print a ticket for every order"
            description="Uses the printer connected to the kitchen screen"
            checked={prefs.printTicket}
            onCheckedChange={(v) => set("printTicket", v)}
          />
        </ToggleCard>
        <Field
          label="Target prep time"
          htmlFor="pref-prep"
          hint="Used for the Avg prep time card and late alerts"
        >
          <TextInput
            id="pref-prep"
            value={prefs.prepTime}
            onChange={(e) => set("prepTime", e.target.value)}
          />
        </Field>
      </Section>

      <Section
        title="Guest menu"
        description="What guests see after they scan a table QR code."
      >
        <ToggleCard>
          <ToggleRow
            title="Show prep times"
            description="Shown next to each dish"
            checked={prefs.showPrep}
            onCheckedChange={(v) => set("showPrep", v)}
          />
          <ToggleRow
            title="Let guests add a tip"
            description="Tips are paid out with your sales"
            checked={prefs.tips}
            onCheckedChange={(v) => set("tips", v)}
            extra={
              prefs.tips ? (
                <div
                  className="flex shrink-0 gap-[6px]"
                  role="radiogroup"
                  aria-label="Suggested tip"
                >
                  {TIPS.map((t) => {
                    const active = prefs.defaultTip === t;
                    return (
                      <button
                        key={t}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        onClick={() => set("defaultTip", t)}
                        className={cn(
                          "rounded-[6px] px-[7px] py-[2px] text-[13px] leading-[18px] tracking-[-0.026px]",
                          active
                            ? "bg-[var(--color-badge-bg)] text-[var(--color-brand-primary)]"
                            : "bg-[var(--color-kbd-bg)] text-[var(--color-text-primary)] hover:bg-[var(--color-nav-item-active)]",
                        )}
                      >
                        {t}%
                      </button>
                    );
                  })}
                </div>
              ) : null
            }
          />
          <ToggleRow
            title="Show sold-out dishes"
            description="Sold-out dishes appear greyed out instead of hidden"
            checked={prefs.showSoldOut}
            onCheckedChange={(v) => set("showSoldOut", v)}
          />
        </ToggleCard>
      </Section>

      <Section
        title="Email notifications"
        description="Sent to your account's email address"
      >
        <div className="flex flex-col gap-[12px]">
          {EMAILS.map((e) => {
            const checked = prefs.emails[e.key];
            return (
              <label
                key={e.key}
                className="flex cursor-pointer items-start gap-[10px]"
              >
                <input
                  type="checkbox"
                  className="peer sr-only"
                  checked={checked}
                  onChange={() =>
                    set("emails", { ...prefs.emails, [e.key]: !checked })
                  }
                />
                <span className="mt-[1px] rounded-[5px] peer-focus-visible:ring-2 peer-focus-visible:ring-[var(--color-border-focus)] peer-focus-visible:ring-offset-2">
                  <CheckboxBox checked={checked} />
                </span>
                <span className="flex min-w-0 flex-1 flex-col gap-[2px]">
                  <span className={T.body}>{e.title}</span>
                  {e.description ? (
                    <span className={T.small}>{e.description}</span>
                  ) : null}
                </span>
              </label>
            );
          })}
        </div>
      </Section>

      <FormActions onCancel={() => setPrefs(saved)} onSave={save} />
    </div>
  );
}
