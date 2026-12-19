import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Repeat } from "meemaw";
import { cn } from "@shared/utils/cn";
import { ROUTES } from "@shared/constants/routes";
import { useToast } from "@shared/context/toast-context";
import { useAuth } from "@shared/context/auth-context";
import { apiClient } from "@shared/services/api-client";
import { EP } from "@shared/constants/endpoints";
import { ApiError } from "@shared/types/api-error";
import { resolveError } from "@shared/api/codes";
import { WaiterAvatar, initialsOf } from "../layout/waiter-shell";

/* Waiter · PIN lock (Figma 6006:3642 mobile, 6006:5123 web). Reached from "Log out". */

const KEYS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "", "0", "del"];

/**
 * @figma-screen Waiter · PIN lock / login
 * @figma-node   2239:2754
 * @figma-url    https://www.figma.com/design/dsroCp3uKgv0ksHAbiB2en/Servd?node-id=2239-2754
 * @figma-mobile 2239:2754
 * @figma-web    2248:2772
 * @figma-verified 2026-12-18
 * @route /waiter/login
 * @figma-note Maps to "Waiter · Me · Session expired (PIN)" (2239:2754 mobile / 2248:2772 web) —
 *   the 4-digit PIN lock, reached from "Log out" or a timed-out session. CORRECTION: the inline
 *   comment above cites 6006:3642/6006:5123, which are stale ids from the OLD Figma file
 *   (t5MZFVZAArNfdpuB8L1WZd) and do NOT exist in the current file. On mock (NOTE-25).
 */
export function WaiterLoginScreen() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { user } = useAuth();
  const [pin, setPin] = useState("");
  const [wrong, setWrong] = useState(false);
  const [locked, setLocked] = useState(false);
  const [checking, setChecking] = useState(false);

  const press = useCallback(
    (key: string) => {
      if (locked || checking) return;
      if (key === "del") {
        setPin(wrong ? "" : pin.slice(0, -1));
        setWrong(false);
        return;
      }
      const next = wrong ? key : pin + key;
      setWrong(false);
      setPin(next);
      if (next.length < 4 || !user) return;
      setChecking(true);
      apiClient
        .post(EP.AUTH_PIN_VERIFY, { userId: user.id, pin: next })
        .then(() => {
          toast(`Welcome back, ${user.name}`, "success");
          navigate(ROUTES.WAITER.CALLS.absPath);
        })
        .catch((err) => {
          if (err instanceof ApiError) {
            const resolved = resolveError(err);
            if (err.code === "SV-AUTH-ERR-0106") setLocked(true);
            else setWrong(true);
            toast(resolved.message, "error");
          }
          setPin("");
        })
        .finally(() => setChecking(false));
    },
    [locked, checking, wrong, pin, user, navigate, toast],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (/^[0-9]$/.test(e.key)) press(e.key);
      else if (e.key === "Backspace") press("del");
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [press]);

  const message = locked
    ? "Too many wrong PINs. A manager has to unlock this device."
    : wrong
      ? "Wrong PIN. Try again."
      : "";

  return (
    <main className="flex min-h-dvh justify-center bg-[var(--color-page-bg)] px-[16px] pb-[24px] pt-[40px] md:pt-[60px]">
      <div className="flex w-full max-w-[380px] flex-col items-center gap-[10px] text-center">
        <WaiterAvatar size={64} initials={initialsOf(user?.name)} />
        <h1 className="text-[22px] font-semibold leading-[28px] text-[var(--color-text-primary)]">
          Welcome back{user?.name ? `, ${user.name.split(" ")[0]}` : ""}
        </h1>
        <p className="text-[14px] leading-[20px] text-[var(--color-text-muted)]">
          The app locked while you were away. Enter your 4 digit PIN.
        </p>
        <div
          role="img"
          aria-label={`${pin.length} of 4 digits entered`}
          className={cn("flex h-[24px] items-end gap-[16px]", wrong && "animate-[pin-shake_320ms_ease-in-out] motion-reduce:animate-none")}
        >
          <Repeat each={[0, 1, 2, 3]}>
            {(i) => (
              <span
                key={i}
                className={cn(
                  "size-[14px] rounded-full transition-colors",
                  i < pin.length
                    ? wrong
                      ? "bg-[var(--color-negative-fg)]"
                      : "bg-[var(--color-text-primary)]"
                    : "border-[1.5px] border-[var(--color-text-muted)]",
                )}
              />
            )}
          </Repeat>
        </div>
        <p role="alert" className="min-h-[18px] text-[13px] font-medium leading-[18px] text-[var(--color-text-danger)]">
          {message}
        </p>
        <div className={cn("grid w-full grid-cols-3 gap-[10px] pt-[6px]", locked && "pointer-events-none opacity-50")}>
          <Repeat each={KEYS}>
            {(k, i) =>
              k === "" ? (
                <span key={`blank-${i}`} aria-hidden="true" />
              ) : (
                <button
                  key={k}
                  type="button"
                  disabled={locked}
                  onClick={() => press(k)}
                  aria-label={k === "del" ? "Delete" : k}
                  className={cn(
                    "flex h-[52px] items-center justify-center rounded-[14px] font-medium leading-[28px] text-[var(--color-text-primary)] transition-[background-color,transform] active:scale-[0.97] motion-reduce:active:scale-100",
                    k === "del"
                      ? "text-[15px] hover:bg-[var(--color-kbd-bg)]"
                      : "bg-[var(--color-panel-bg)] text-[22px] hover:bg-[var(--color-kbd-bg)]",
                  )}
                >
                  {k === "del" ? "Delete" : k}
                </button>
              )
            }
          </Repeat>
        </div>
        <button
          type="button"
          onClick={() => navigate(ROUTES.ONBOARDING.LOGIN.absPath)}
          className="text-[14px] font-semibold leading-[20px] text-[var(--color-brand-primary)] hover:underline"
        >
          Not {user?.name?.split(" ")[0] ?? "you"}? Switch user
        </button>
      </div>
    </main>
  );
}
