import { describe, expect, it } from "vitest";
import { careLogSchema } from "@/lib/storage/schema";
import type { CareLog } from "@/lib/storage/types";
import {
  defaultTemperatureUnit,
  feverNeedsCallNow,
  formatTemperature,
  isFever,
  parseTemperature,
  recentSymptomLogs,
  symptomEntryText,
} from "./symptoms";

const at = (y: number, m: number, d: number, h: number, min = 0) =>
  new Date(y, m - 1, d, h, min).toISOString();

function entry(iso: string, over: Partial<CareLog> = {}): CareLog {
  return { id: `s-${iso}`, babyId: "b", kind: "symptom", at: iso, symptoms: [], ...over };
}

describe("parseTemperature", () => {
  it("reads a reading in either unit, with a comma or a point, to one decimal", () => {
    expect(parseTemperature("38.45", "C")).toEqual({ value: 38.5, unit: "C" });
    expect(parseTemperature("38,2", "C")).toEqual({ value: 38.2, unit: "C" });
    expect(parseTemperature(" 101 ", "F")).toEqual({ value: 101, unit: "F" });
  });

  it("is null when empty and invalid outside a baby's range or in the wrong unit", () => {
    expect(parseTemperature("  ", "C")).toBeNull();
    expect(parseTemperature("384", "C")).toBe("invalid");
    expect(parseTemperature("38", "F")).toBe("invalid");
    expect(parseTemperature("101", "C")).toBe("invalid");
    expect(parseTemperature("warm", "C")).toBe("invalid");
  });
});

describe("fever", () => {
  it("starts at 38.0 °C and 100.4 °F", () => {
    expect(isFever({ value: 38, unit: "C" })).toBe(true);
    expect(isFever({ value: 37.9, unit: "C" })).toBe(false);
    expect(isFever({ value: 100.4, unit: "F" })).toBe(true);
    expect(isFever({ value: 100.2, unit: "F" })).toBe(false);
  });

  it("needs a call right away only under 3 months", () => {
    const fever = { value: 38.3, unit: "C" as const };
    expect(feverNeedsCallNow(fever, "2026-10-01", new Date(2026, 11, 1))).toBe(true); // 61 days
    expect(feverNeedsCallNow(fever, "2026-08-01", new Date(2026, 11, 1))).toBe(false); // 4 months
    expect(feverNeedsCallNow({ value: 37.5, unit: "C" }, "2026-10-01", new Date(2026, 11, 1))).toBe(false);
    expect(feverNeedsCallNow(undefined, "2026-10-01", new Date(2026, 11, 1))).toBe(false);
  });
});

describe("symptomEntryText", () => {
  const labels: Record<string, string> = { fever: "Fever", cough: "Cough" };
  const label = (id: string) => labels[id] ?? id;

  it("puts the temperature first, then the symptoms", () => {
    expect(
      symptomEntryText({ temperature: { value: 38.4, unit: "C" }, symptoms: ["fever", "cough"] }, label, "Note", "en"),
    ).toBe("38.4 °C · Fever, Cough");
    expect(symptomEntryText({ symptoms: ["cough", "ear-pulling"] }, label, "Note", "en")).toBe("Cough, ear-pulling");
    expect(symptomEntryText({ symptoms: ["fever", "cough"] }, label, "备注", "zh")).toBe("Fever、Cough");
  });

  it("reads as a note when the entry is only a note", () => {
    expect(symptomEntryText({ symptoms: [] }, label, "Note", "en")).toBe("Note");
  });

  it("formats temperatures with their unit", () => {
    expect(formatTemperature({ value: 101.2, unit: "F" })).toBe("101.2 °F");
  });
});

describe("recentSymptomLogs and defaultTemperatureUnit", () => {
  const now = new Date(2026, 10, 30, 20);
  const logs: CareLog[] = [
    entry(at(2026, 11, 28, 9), { temperature: { value: 101, unit: "F" } }),
    entry(at(2026, 11, 30, 7), { symptoms: ["cough"] }),
    entry(at(2026, 11, 1, 7), { symptoms: ["rash"] }),
    { id: "d", babyId: "b", kind: "diaper", at: at(2026, 11, 30, 8), diaper: "wet" },
  ];

  it("lists the last two weeks of symptom entries, newest first", () => {
    expect(recentSymptomLogs(logs, now).map((l) => l.at)).toEqual([at(2026, 11, 30, 7), at(2026, 11, 28, 9)]);
  });

  it("starts the next temperature in the last unit used, else the locale's habit", () => {
    expect(defaultTemperatureUnit(logs, "zh")).toBe("F");
    expect(defaultTemperatureUnit([], "zh")).toBe("C");
    expect(defaultTemperatureUnit([], "en")).toBe("F");
  });
});

describe("careLogSchema for symptom entries", () => {
  it("accepts an entry with symptoms, a temperature, and a note", () => {
    const ok = careLogSchema.safeParse(
      entry(at(2026, 11, 30, 7), {
        symptoms: ["fever", "cough"],
        temperature: { value: 38.6, unit: "C" },
        notes: "Woke twice coughing; gave the dose the doctor said.",
      }),
    );
    expect(ok.success).toBe(true);
  });

  it("keeps a symptom id it does not know, from a newer app version", () => {
    expect(careLogSchema.safeParse(entry(at(2026, 11, 30, 7), { symptoms: ["ear-pulling"] })).success).toBe(true);
  });

  it("refuses a temperature no thermometer reads on a baby", () => {
    expect(
      careLogSchema.safeParse(entry(at(2026, 11, 30, 7), { temperature: { value: 384, unit: "C" } })).success,
    ).toBe(false);
    expect(
      careLogSchema.safeParse(entry(at(2026, 11, 30, 7), { temperature: { value: 38, unit: "F" } })).success,
    ).toBe(false);
  });
});
