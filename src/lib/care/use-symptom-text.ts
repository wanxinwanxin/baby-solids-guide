"use client";

import { useLocale, useMsgs } from "@/lib/i18n/LocaleProvider";
import { careMsgs } from "@/lib/i18n/messages/care";
import type { CareLog, IllnessSymptom } from "@/lib/storage/types";
import { symptomEntryText } from "./symptoms";

type CareText = { [K in keyof typeof careMsgs]: string };

const SYMPTOM_KEY: Record<IllnessSymptom, keyof typeof careMsgs> = {
  fever: "symptomFever",
  cough: "symptomCough",
  congestion: "symptomCongestion",
  vomiting: "symptomVomiting",
  diarrhea: "symptomDiarrhea",
  rash: "symptomRash",
  fussy: "symptomFussy",
  sleepy: "symptomSleepy",
  "eating-less": "symptomEatingLess",
  "fewer-wet-diapers": "symptomFewerWet",
};

/** The label for a symptom id. An id from a newer app version shows as itself. */
export function symptomLabel(id: string, t: CareText): string {
  const key = SYMPTOM_KEY[id as IllnessSymptom];
  return key ? t[key] : id;
}

/** "38.4 °C · Fever, Cough": the one-line text of a symptom entry, in the page's language. */
export function useSymptomEntryText(): (log: CareLog) => string {
  const t = useMsgs(careMsgs);
  const locale = useLocale();
  return (log) => symptomEntryText(log, (id) => symptomLabel(id, t), t.symptomNoteOnly, locale);
}
