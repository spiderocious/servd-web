import { useSyncExternalStore } from "react";

/** Shift status shared by the waiter header pill and the Me screen (mock, per session). */
export type ShiftStatus = "on" | "break" | "off";

export interface ShiftState {
  status: ShiftStatus;
  /** Break length in minutes; null means "until back". */
  breakMinutes: number | null;
  /** Epoch ms when the current break started. */
  breakStartedAt: number | null;
}

const KEY = "servd-waiter-shift";
const DEFAULT: ShiftState = { status: "on", breakMinutes: null, breakStartedAt: null };

function read(): ShiftState {
  try {
    const raw = sessionStorage.getItem(KEY);
    return raw ? { ...DEFAULT, ...(JSON.parse(raw) as ShiftState) } : DEFAULT;
  } catch {
    return DEFAULT;
  }
}

let state: ShiftState = read();
const listeners = new Set<() => void>();

function set(next: ShiftState) {
  state = next;
  sessionStorage.setItem(KEY, JSON.stringify(next));
  listeners.forEach((l) => l());
}

export const shiftActions = {
  startBreak(minutes: number | null) {
    set({ status: "break", breakMinutes: minutes, breakStartedAt: Date.now() });
  },
  endBreak() {
    set({ ...DEFAULT });
  },
  endShift() {
    set({ status: "off", breakMinutes: null, breakStartedAt: null });
  },
  startShift() {
    set({ ...DEFAULT });
  },
};

export function useShift(): ShiftState {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => state,
  );
}
