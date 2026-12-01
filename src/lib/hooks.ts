"use client";

import { useMemo, useSyncExternalStore } from "react";
import type {
  ActivityLog,
  AllergenOverride,
  BabyProfile,
  CareLog,
  CheckIn,
  ExposureLog,
  Intervention,
  Plan,
  SleepSession,
} from "@/lib/storage/types";
import { isEmptyPlan, useGuideStore } from "@/lib/storage/store";
import { enabledModules, type ModuleId } from "@/lib/modules";

const emptySubscribe = () => () => {};

/**
 * True after hydration on the client, false during SSR — gates UI that reads
 * the persisted store so server and first client render stay identical.
 */
export function useHydrated(): boolean {
  return useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );
}

/** The baby currently selected in the switcher (or the only baby). */
export function useActiveBaby(): BabyProfile | null {
  const babies = useGuideStore((s) => s.babies);
  const activeBabyId = useGuideStore((s) => s.activeBabyId);
  return useMemo(
    () => babies.find((b) => b.id === activeBabyId) ?? babies[0] ?? null,
    [babies, activeBabyId],
  );
}

export function useActiveLogs(): ExposureLog[] {
  const baby = useActiveBaby();
  const logs = useGuideStore((s) => s.logs);
  return useMemo(() => (baby ? logs.filter((l) => l.babyId === baby.id) : []), [logs, baby]);
}

export function useActiveOverrides(): AllergenOverride[] {
  const baby = useActiveBaby();
  const overrides = useGuideStore((s) => s.overrides);
  return useMemo(() => (baby ? overrides.filter((o) => o.babyId === baby.id) : []), [overrides, baby]);
}

export function useActiveCheckIns(): CheckIn[] {
  const baby = useActiveBaby();
  const checkIns = useGuideStore((s) => s.checkIns);
  return useMemo(() => (baby ? checkIns.filter((c) => c.babyId === baby.id) : []), [checkIns, baby]);
}

export function useActiveSleepSessions(): SleepSession[] {
  const baby = useActiveBaby();
  const sessions = useGuideStore((s) => s.sleepSessions);
  return useMemo(
    () => (baby ? sessions.filter((s) => s.babyId === baby.id) : []),
    [sessions, baby],
  );
}

export function useActiveCareLogs(): CareLog[] {
  const baby = useActiveBaby();
  const careLogs = useGuideStore((s) => s.careLogs);
  return useMemo(
    () => (baby ? careLogs.filter((l) => l.babyId === baby.id) : []),
    [careLogs, baby],
  );
}

export function useActiveActivityLogs(): ActivityLog[] {
  const baby = useActiveBaby();
  const activityLogs = useGuideStore((s) => s.activityLogs);
  return useMemo(
    () => (baby ? activityLogs.filter((a) => a.babyId === baby.id) : []),
    [activityLogs, baby],
  );
}

export function useActivePlan(): Plan | null {
  const baby = useActiveBaby();
  const plans = useGuideStore((s) => s.plans);
  return useMemo(() => {
    if (!baby) return null;
    // An entries-less plan is a cleared plan (see store.clearPlan) — no plan.
    const plan = plans.find((p) => p.babyId === baby.id);
    return isEmptyPlan(plan) ? null : (plan ?? null);
  }, [plans, baby]);
}

/**
 * The active baby's intervention plan when the family has switched it on,
 * else null. Intervention mode is a per-baby setting on the profile, so it
 * reaches every member through the ordinary profile sync.
 */
export function useIntervention(): Intervention | null {
  const baby = useActiveBaby();
  return baby?.intervention?.enabled ? baby.intervention : null;
}

/**
 * The trackers that are on for the active baby (design/modules.md). The
 * server cannot read the local profile, so until hydration every module
 * reads as on, which keeps the first client render equal to the server's.
 */
export function useModules(): ReadonlySet<ModuleId> {
  const hydrated = useHydrated();
  const baby = useActiveBaby();
  return useMemo(() => enabledModules(hydrated ? baby : null), [hydrated, baby]);
}
