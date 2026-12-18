import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Repeat } from "meemaw";
import { cn } from "@shared/utils/cn";
import { ROUTES } from "@shared/constants/routes";
import { useToast } from "@shared/context/toast-context";
import { WaiterAvatar } from "../layout/waiter-shell";
import { shiftActions } from "../model/shift-store";

/* Waiter · PIN lock (Figma 6006:3642 mobile, 6006:5123 web). Reached from "Log out". */

/** Mock PIN for the demo build (no auth backend yet). */
const MOCK_PIN = "1234";
const MAX_TRIES = 3;
const KEYS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "", "0", "del"];

export function WaiterLoginScreen() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [pin, setPin] = useState("");
  const [triesLeft, setTriesLeft] = useState(MAX_TRIES);
  const [wrong, setWrong] = useState(false);
  const locked = triesLeft === 0;

  const press = useCallback(
    (key: string) => {
      if (locked) return;
      if (key === "del") {
        setPin(wrong ? "" : pin.slice(0, -1));
        setWrong(false);
        return;
      }
      const next = wrong ? key : pin + key;
      setWrong(false);
      setPin(next);
      if (next.length < 4) return;
      if (next === MOCK_PIN) {
        shiftActions.startShift();
        toast("Welcome back, Tunde", "success");
        navigate(ROUTES.WAITER.CALLS.absPath);
        return;
      }
      setWrong(true);
      setTriesLeft((t) => Math.max(0, t - 1));
    },
    [locked, wrong, pin, navigate, toast],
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
      ? `Wrong PIN. ${triesLeft} ${triesLeft === 1 ? "try" : "tries"} left before a manager has to unlock you.`
      : "";

  return (
    <main className="flex min-h-dvh justify-center bg-[var(--color-page-bg)] px-[16px] pb-[24px] pt-[40px] md:pt-[60px]">
      <div className="flex w-full max-w-[380px] flex-col items-center gap-[10px] text-center">
        <WaiterAvatar size={64} />
        <h1 className="text-[22px] font-semibold leading-[28px] text-[var(--color-text-primary)]">Welcome back, Tunde</h1>
        <p className="text-[14px] leading-[20px] text-[var(--color-text-muted)]">
          You were away for 20 minutes, so we locked the app. Enter your 4 digit PIN.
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
          Not Tunde? Switch user
        </button>
      </div>
    </main>
  );
}
