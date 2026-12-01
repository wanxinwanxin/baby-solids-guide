import type { Locale } from "@/lib/i18n/config";
import { TEMPERATURE_RANGE } from "@/lib/storage/schema";
import type { CareLog, Temperature, TemperatureUnit } from "@/lib/storage/types";

/**
 * Symptom entries (user feedback, 2026-11-30): "a section for symptoms so I
 * can record anything I noticed throughout the course of any illness". Each
 * entry is a CareLog of kind "symptom" (signs, a temperature, a note) at one
 * moment; the illness is the run of entries over the following days. Pure
 * helpers here; the card is src/app/care/SymptomsCard.tsx.
 */

const DAY = 24 * 60 * 60 * 1000;

/** How far back the symptoms card lists entries: long enough for one illness. */
export const SYMPTOM_TIMELINE_DAYS = 14;

/** 38.0 °C / 100.4 °F, the fever line the AAP uses. */
const FEVER_C = 38;

export const isSymptomLog = (l: CareLog) => l.kind === "symptom";

/**
 * A typed temperature: null when the field is empty, "invalid" when it is not
 * a reading a thermometer gives on a baby in that unit. A comma works as the
 * decimal mark ("38,5"). The value keeps one decimal.
 */
export function parseTemperature(text: string, unit: TemperatureUnit): Temperature | null | "invalid" {
  const s = text.trim().replace(",", ".");
  if (s === "") return null;
  const v = Number(s);
  const range = TEMPERATURE_RANGE[unit];
  if (!Number.isFinite(v) || v < range.min || v > range.max) return "invalid";
  return { value: Math.round(v * 10) / 10, unit };
}

/** "38.4 °C", "101.2 °F". */
export function formatTemperature(t: Temperature): string {
  return `${t.value} °${t.unit}`;
}

export function toCelsius(t: Temperature): number {
  return t.unit === "C" ? t.value : ((t.value - 32) * 5) / 9;
}

/** At or above 38.0 °C (100.4 °F). Rounded first, so 100.4 °F counts. */
export function isFever(t: Temperature): boolean {
  return Math.round(toCelsius(t) * 10) / 10 >= FEVER_C;
}

/**
 * A fever in a baby younger than 3 months (90 days) needs a call to the
 * pediatrician right away, whatever else the entry says (AAP). Age is
 * chronological: the rule is about the newborn immune system, not feeding.
 */
export function feverNeedsCallNow(t: Temperature | undefined, birthDate: string, at: Date): boolean {
  if (!t || !isFever(t)) return false;
  const [y, m, d] = birthDate.split("-").map(Number);
  const ageDays = (at.getTime() - new Date(y, m - 1, d).getTime()) / DAY;
  return ageDays < 90;
}

/**
 * The one-line text of an entry: "38.4 °C · Fever, Cough". An entry with
 * only a note reads as `noteOnly`; the note itself shows under the line.
 */
export function symptomEntryText(
  log: Pick<CareLog, "symptoms" | "temperature">,
  label: (id: string) => string,
  noteOnly: string,
  locale: Locale,
): string {
  const parts: string[] = [];
  if (log.temperature) parts.push(formatTemperature(log.temperature));
  const signs = (log.symptoms ?? []).map(label);
  if (signs.length > 0) parts.push(signs.join(locale === "zh" ? "、" : ", "));
  return parts.join(" · ") || noteOnly;
}

/** Symptom entries from the last `days` days, newest first. */
export function recentSymptomLogs(logs: CareLog[], now: Date, days = SYMPTOM_TIMELINE_DAYS): CareLog[] {
  const since = now.getTime() - days * DAY;
  return logs
    .filter((l) => isSymptomLog(l) && new Date(l.at).getTime() >= since)
    .sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime());
}

/** The unit the next temperature starts in: the last one typed, else the locale's habit. */
export function defaultTemperatureUnit(logs: CareLog[], locale: Locale): TemperatureUnit {
  const last = logs
    .filter((l) => l.temperature)
    .reduce<CareLog | null>((a, l) => (!a || l.at > a.at ? l : a), null);
  return last?.temperature?.unit ?? (locale === "zh" ? "C" : "F");
}
