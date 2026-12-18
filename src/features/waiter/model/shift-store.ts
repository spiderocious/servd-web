import { useCallback, useEffect, useState } from "react";
import { apiClient } from "@shared/services/api-client";
import { EP } from "@shared/constants/endpoints";
import { ApiError } from "@shared/types/api-error";

/** Mirrors the backend's shift.State constants (shift.types.go). */
export type ShiftStatus = "scheduled" | "on" | "break" | "off";

export interface ShiftView {
  id: string;
  userId: string;
  branchId: string;
  state: ShiftStatus;
  scheduledStart: string | null;
  scheduledEnd: string | null;
  areasPlanned: string[];
  areasTonight: string[];
  startedAt: string | null;
  breakStartedAt: string | null;
  /** Planned break length in minutes; null = open-ended ("until I'm back"). */
  breakMinutes: number | null;
  coverUserId: string | null;
  /** Who took over this waiter's tables at end of shift, if named. */
  handoverUserId: string | null;
  endsAt: string | null;
}

export interface RosterEntryView {
  userId: string;
  name: string;
  state: "on" | "break";
  areasTonight: string[];
  startedAt: string | null;
}

export interface MeView {
  current: ShiftView | null;
  next: ShiftView | null;
}

/** The waiter "Me" screen's shift state: GET /staff/shift is the source of truth, polled + refetched after every action. */
export function useShift() {
  const [me, setMe] = useState<MeView | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const res = await apiClient.get<MeView>(EP.STAFF_SHIFT);
      setMe(res);
    } catch {
      setMe(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const current = me?.current ?? null;
  const status: ShiftStatus = current?.state ?? "off";

  return {
    loading,
    status,
    current,
    next: me?.next ?? null,
    breakMinutes: current?.breakMinutes ?? null,
    breakStartedAt: current?.breakStartedAt ? new Date(current.breakStartedAt).getTime() : null,
    areasTonight: current?.areasTonight ?? [],
    refresh: load,
  };
}

async function unwrap(call: Promise<unknown>) {
  try {
    await call;
  } catch (err) {
    if (err instanceof ApiError) throw err;
    throw err;
  }
}

export const shiftActions = {
  start(branchId: string, areasTonight?: string[]) {
    return unwrap(apiClient.post(EP.STAFF_SHIFT_START, { branchId, areasTonight }));
  },
  startBreak(coverUserId?: string | null, minutes?: number | null) {
    return unwrap(apiClient.post(EP.STAFF_SHIFT_BREAK, { coverUserId, minutes }));
  },
  endBreak() {
    return unwrap(apiClient.post(EP.STAFF_SHIFT_RESUME, {}));
  },
  endShift(handoverUserId?: string | null) {
    return unwrap(apiClient.post(EP.STAFF_SHIFT_END, { handoverUserId }));
  },
};
