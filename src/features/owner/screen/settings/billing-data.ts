import { useSyncExternalStore } from "react";

/**
 * Minimal real-billing shim for screens not yet wired for Stage E/F (roles-tab.tsx needs the
 * current plan code to gate custom-role creation). The actual Billing/Change-plan screens fetch
 * real data directly from GET /owner/billing and GET /plans (see billing-tab.tsx and
 * owner-settings-plan-screen.tsx) and call setCurrentPlanCode() once loaded, rather than reading
 * or writing through this store. Delete this once Stage F wires roles-tab.tsx to real billing data
 * directly.
 */

let currentPlanCode = "starter";
const listeners = new Set<() => void>();

export function setCurrentPlanCode(code: string) {
  currentPlanCode = code;
  listeners.forEach((l) => l());
}

export function useCurrentPlanCode() {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => currentPlanCode,
  );
}
