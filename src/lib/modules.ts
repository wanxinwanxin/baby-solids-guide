/**
 * The optional trackers ("modules") a family can turn off, and which part
 * of the app each one owns (feedback 2026-12-01; design/modules.md).
 * Solids is the core of the app and is not a module.
 *
 * Pure module: the baby profile keeps the saved choice as `modulesOff`, the
 * ids of the modules the family turned off. The app reads it through
 * enabledModules, never directly.
 */

import type { TodayWidgetId } from "@/lib/today-layout";

/** All modules, in the order the settings list shows them. */
export const MODULE_IDS = [
  "breastfeeding",
  "bottles",
  "diapers",
  "sleep",
  "activities",
  "symptoms",
] as const;

export type ModuleId = (typeof MODULE_IDS)[number];

export const isModuleId = (id: unknown): id is ModuleId =>
  typeof id === "string" && (MODULE_IDS as readonly string[]).includes(id);

/** The modules that live on /care. Its tab and links show while one is on. */
export const CARE_MODULES: readonly ModuleId[] = ["breastfeeding", "bottles", "diapers", "symptoms"];

/**
 * The modules each Full day Today card belongs to. A card shows while at
 * least one of its modules is on; a card not listed here is solids and
 * always shows. Today's progress counts five activities out of six
 * segments, so it follows the activities module.
 */
export const WIDGET_MODULES: Partial<Record<TodayWidgetId, readonly ModuleId[]>> = {
  progress: ["activities"],
  sleep: ["sleep"],
  feeding: ["breastfeeding", "bottles"],
  diapers: ["diapers"],
  activities: ["activities"],
  symptoms: ["symptoms"],
};

/** The shape of the profile fields this module reads. */
type ModuleProfile = {
  modulesOff?: unknown;
  intervention?: { enabled?: boolean } | null;
} | null | undefined;

/** Longest id kept in a saved list, and the most ids kept (matches the schema). */
const ID_MAX = 40;
const LIST_MAX = 50;

/**
 * The turned-off modules this release knows, from whatever the profile
 * saved: unknown ids and repeats go away, and the rest come back in the
 * default order. A missing or broken value means nothing is off.
 */
export function normalizeModulesOff(saved: unknown): ModuleId[] {
  if (!Array.isArray(saved)) return [];
  return MODULE_IDS.filter((id) => saved.includes(id));
}

/**
 * The modules that must stay on right now. The feeding and sleep plan
 * (intervention mode) schedules bottles and naps, so it keeps both on.
 */
export function lockedModules(profile: ModuleProfile): ModuleId[] {
  return profile?.intervention?.enabled ? ["bottles", "sleep"] : [];
}

/**
 * The modules that are on for this baby: every module that is not turned
 * off, plus any module the plan keeps on. No profile means everything is on.
 */
export function enabledModules(profile: ModuleProfile): ReadonlySet<ModuleId> {
  const off = new Set(normalizeModulesOff(profile?.modulesOff));
  for (const id of lockedModules(profile)) off.delete(id);
  return new Set(MODULE_IDS.filter((id) => !off.has(id)));
}

/** True when at least one of the modules is on. An empty list is solids: always on. */
export function anyOn(enabled: ReadonlySet<ModuleId>, ids: readonly ModuleId[]): boolean {
  return ids.length === 0 || ids.some((id) => enabled.has(id));
}

/** True when the Full day Today card can show (its module is on, or it is solids). */
export function widgetOn(enabled: ReadonlySet<ModuleId>, id: TodayWidgetId): boolean {
  return anyOn(enabled, WIDGET_MODULES[id] ?? []);
}

/**
 * The new saved list after turning one module on or off. Only that id
 * changes: ids this release does not know (saved by a newer app version)
 * stay, so an edit here never undoes a choice made there.
 */
export function withModule(saved: unknown, id: ModuleId, on: boolean): string[] {
  const kept = (Array.isArray(saved) ? saved : []).filter(
    (s, i, all): s is string =>
      typeof s === "string" && s.length > 0 && s.length <= ID_MAX && s !== id && all.indexOf(s) === i,
  );
  const next = on ? kept : [...kept, id];
  return next.slice(-LIST_MAX);
}
