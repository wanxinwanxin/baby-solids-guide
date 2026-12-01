"use client";

import Link from "next/link";
import { useState } from "react";
import { fmt, type Locale } from "@/lib/i18n/config";
import { useLocale, useMsgs } from "@/lib/i18n/LocaleProvider";
import { careMsgs } from "@/lib/i18n/messages/care";
import { datetimeMsgs } from "@/lib/i18n/messages/datetime";
import {
  defaultTemperatureUnit,
  feverNeedsCallNow,
  parseTemperature,
  recentSymptomLogs,
  SYMPTOM_TIMELINE_DAYS,
} from "@/lib/care/symptoms";
import { symptomLabel, useSymptomEntryText } from "@/lib/care/use-symptom-text";
import { formatTime } from "@/lib/sleep/model";
import { TEMPERATURE_RANGE } from "@/lib/storage/schema";
import { newId, useGuideStore } from "@/lib/storage/store";
import {
  ILLNESS_SYMPTOMS,
  type CareLog,
  type Temperature,
  type TemperatureUnit,
} from "@/lib/storage/types";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { DateTimeField } from "@/components/DateTimeField";
import { TimeConfirm } from "@/components/TimeConfirm";
import { cn } from "@/lib/utils";

/**
 * Symptoms on /care (user feedback, 2026-11-30): "a section for symptoms so
 * I can record anything I noticed throughout the course of any illness".
 * Each entry is a moment (signs, a temperature, a note), stored as a CareLog
 * of kind "symptom" so it syncs through the existing care tables. The card
 * lists the last two weeks of entries under the form, so the whole illness
 * reads top to bottom, ready to show the doctor.
 */

const MIN = 60 * 1000;
const HOUR = 60 * MIN;
/** Matches careLogSchema.notes. */
const NOTE_MAX = 500;

type CareText = { [K in keyof typeof careMsgs]: string };

function Chip({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        "min-h-9 rounded-lg border px-3 py-1.5 text-sm font-medium transition-colors",
        active ? "border-primary bg-primary text-primary-foreground" : "hover:border-primary/60",
      )}
    >
      {children}
    </button>
  );
}

type Draft = { symptoms: string[]; tempText: string; unit: TemperatureUnit; note: string };

type DraftRead =
  | { ok: true; symptoms: string[]; temperature: Temperature | undefined; notes: string | undefined }
  | { ok: false; error: "empty" | "temperature" };

function readDraft(d: Draft): DraftRead {
  const temperature = parseTemperature(d.tempText, d.unit);
  if (temperature === "invalid") return { ok: false, error: "temperature" };
  const notes = d.note.trim().slice(0, NOTE_MAX) || undefined;
  if (d.symptoms.length === 0 && !temperature && !notes) return { ok: false, error: "empty" };
  return { ok: true, symptoms: d.symptoms, temperature: temperature ?? undefined, notes };
}

function draftError(error: "empty" | "temperature", unit: TemperatureUnit, t: CareText): string {
  if (error === "empty") return t.symptomNeedsSomething;
  const r = TEMPERATURE_RANGE[unit];
  return fmt(t.temperatureInvalid, { min: r.min, max: r.max, unit });
}

/** The symptom chips, the temperature with its unit, and the note — shared by new and edit. */
function SymptomFields({
  id,
  draft,
  onChange,
}: {
  id: string;
  draft: Draft;
  onChange: (d: Draft) => void;
}) {
  const t = useMsgs(careMsgs);
  // A symptom the app no longer lists (or a newer one) stays on the entry.
  const extra = draft.symptoms.filter((s) => !(ILLNESS_SYMPTOMS as readonly string[]).includes(s));
  const toggle = (s: string) =>
    onChange({
      ...draft,
      symptoms: draft.symptoms.includes(s) ? draft.symptoms.filter((x) => x !== s) : [...draft.symptoms, s],
    });
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2" role="group" aria-label={t.symptomsTitle}>
        {[...ILLNESS_SYMPTOMS, ...extra].map((s) => (
          <Chip key={s} active={draft.symptoms.includes(s)} onClick={() => toggle(s)}>
            {symptomLabel(s, t)}
          </Chip>
        ))}
      </div>
      <div className="flex flex-wrap items-end gap-2">
        <div className="space-y-0.5">
          <label htmlFor={`${id}-temp`} className="block text-[11px] text-muted-foreground">
            {t.temperatureLabel}
          </label>
          <Input
            id={`${id}-temp`}
            type="text"
            inputMode="decimal"
            autoComplete="off"
            placeholder={draft.unit === "C" ? "38.2" : "100.8"}
            value={draft.tempText}
            onChange={(e) => onChange({ ...draft, tempText: e.target.value })}
            className="w-24"
          />
        </div>
        {(["C", "F"] as const).map((u) => (
          <Chip key={u} active={draft.unit === u} onClick={() => onChange({ ...draft, unit: u })}>
            °{u}
          </Chip>
        ))}
      </div>
      <div className="space-y-0.5">
        <label htmlFor={`${id}-note`} className="block text-[11px] text-muted-foreground">
          {t.noteLabel}
        </label>
        <Textarea
          id={`${id}-note`}
          rows={3}
          maxLength={NOTE_MAX}
          placeholder={t.symptomNotePlaceholder}
          value={draft.note}
          onChange={(e) => onChange({ ...draft, note: e.target.value })}
        />
      </div>
    </div>
  );
}

/** The under-3-months fever line, with its source. */
function FeverCallNow({ t }: { t: CareText }) {
  return (
    <p role="alert" className="rounded-xl border border-destructive/50 bg-destructive/5 px-3 py-2 text-sm">
      {t.feverCallNow}{" "}
      <a
        href="https://www.healthychildren.org/English/health-issues/conditions/fever/Pages/When-to-Call-the-Pediatrician.aspx"
        target="_blank"
        rel="noreferrer"
        className="text-xs underline underline-offset-2"
      >
        {t.feverSource}
      </a>
    </p>
  );
}

function dayLabel(at: number, locale: Locale): string {
  return new Intl.DateTimeFormat(locale === "zh" ? "zh-CN" : "en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
  }).format(new Date(at));
}

/** One symptom entry — the journal row pattern of /care (Edit pill, delete inside). */
export function SymptomRow({
  log,
  onUpdate,
  onDelete,
}: {
  log: CareLog;
  onUpdate: (id: string, patch: Partial<Omit<CareLog, "id" | "babyId">>) => void;
  onDelete: (id: string) => void;
}) {
  const locale = useLocale();
  const t = useMsgs(careMsgs);
  const dt = useMsgs(datetimeMsgs);
  const entryText = useSymptomEntryText();
  const [editing, setEditing] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [editAt, setEditAt] = useState<Date | null>(null);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [error, setError] = useState<string | null>(null);

  const atMs = new Date(log.at).getTime();

  function startEditing() {
    setEditAt(new Date(log.at));
    setDraft({
      symptoms: log.symptoms ?? [],
      tempText: log.temperature ? String(log.temperature.value) : "",
      unit: log.temperature?.unit ?? defaultTemperatureUnit([], locale),
      note: log.notes ?? "",
    });
    setConfirmingDelete(false);
    setError(null);
    setEditing(true);
  }

  function saveEdits() {
    if (!editAt) {
      setError(dt.timeInvalid);
      return;
    }
    if (!draft) return;
    const read = readDraft(draft);
    if (!read.ok) {
      setError(draftError(read.error, draft.unit, t));
      return;
    }
    onUpdate(log.id, {
      at: editAt.toISOString(),
      symptoms: read.symptoms,
      temperature: read.temperature,
      notes: read.notes,
    });
    setEditing(false);
  }

  return (
    <li className="rounded-xl border px-4 py-2.5">
      <div className="flex items-center justify-between gap-3">
        <span className="text-sm">
          <span className="font-data">{formatTime(atMs, locale)}</span>
          <span aria-hidden="true" className="mx-2">
            🤒
          </span>
          {entryText(log)}
        </span>
        <button
          type="button"
          onClick={editing ? () => setEditing(false) : startEditing}
          aria-expanded={editing}
          aria-label={fmt(t.editAria, { what: t.symptomsTitle, time: formatTime(atMs, locale) })}
          className="inline-flex min-h-9 shrink-0 items-center rounded-full border px-3 text-xs font-medium text-muted-foreground hover:border-primary/60 hover:text-foreground"
        >
          {editing ? t.cancel : t.editEntry}
        </button>
      </div>

      {log.notes && !editing && (
        <p className="mt-1 whitespace-pre-wrap text-xs text-muted-foreground">{log.notes}</p>
      )}

      {editing && draft && (
        <div className="mt-3 space-y-3 border-t pt-3">
          <DateTimeField id={`edit-${log.id}-at`} label={t.noticedAt} initial={editAt} onChange={setEditAt} />
          <SymptomFields id={`edit-${log.id}`} draft={draft} onChange={setDraft} />
          {error && <p className="text-sm text-destructive">{error}</p>}
          <div className="flex flex-wrap items-center gap-2">
            <Button size="sm" onClick={saveEdits}>
              {t.saveChanges}
            </Button>
            <Button size="sm" variant="outline" onClick={() => setEditing(false)}>
              {t.cancel}
            </Button>
            {confirmingDelete ? (
              <span className="ml-auto flex items-center gap-2 text-xs">
                <span>{t.deleteConfirm}</span>
                <Button size="sm" variant="destructive" onClick={() => onDelete(log.id)}>
                  {t.yesDelete}
                </Button>
                <Button size="sm" variant="outline" onClick={() => setConfirmingDelete(false)}>
                  {t.keepEntry}
                </Button>
              </span>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmingDelete(true)}
                className="ml-auto inline-flex min-h-9 items-center text-xs text-destructive underline-offset-2 hover:underline"
              >
                {t.deleteEntry}
              </button>
            )}
          </div>
        </div>
      )}
    </li>
  );
}

export function SymptomsCard({
  babyId,
  birthDate,
  careLogs,
  now,
}: {
  babyId: string;
  birthDate: string;
  careLogs: CareLog[];
  now: Date;
}) {
  const locale = useLocale();
  const t = useMsgs(careMsgs);
  const addCareLog = useGuideStore((s) => s.addCareLog);
  const updateCareLog = useGuideStore((s) => s.updateCareLog);
  const deleteCareLog = useGuideStore((s) => s.deleteCareLog);

  const [draft, setDraft] = useState<Draft>(() => ({
    symptoms: [],
    tempText: "",
    unit: defaultTemperatureUnit(careLogs, locale),
    note: "",
  }));
  const recent = recentSymptomLogs(careLogs, now);
  const byDay: { key: string; at: number; logs: CareLog[] }[] = [];
  for (const l of recent) {
    const d = new Date(l.at);
    const key = `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
    const last = byDay.at(-1);
    if (last?.key === key) last.logs.push(l);
    else byDay.push({ key, at: d.getTime(), logs: [l] });
  }

  // The under-3-months fever line: for the reading being typed, and for the
  // latest entry while it is still recent.
  const typed = parseTemperature(draft.tempText, draft.unit);
  const latest = recent[0];
  const showFeverCall =
    (typed !== null && typed !== "invalid" && feverNeedsCallNow(typed, birthDate, now)) ||
    (!!latest &&
      now.getTime() - new Date(latest.at).getTime() < 24 * HOUR &&
      feverNeedsCallNow(latest.temperature, birthDate, new Date(latest.at)));

  const read = readDraft(draft);

  return (
    <Card id="symptoms" className="scroll-mt-20">
      <CardHeader>
        <CardTitle>{t.symptomsTitle}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <p className="text-sm text-muted-foreground">{t.symptomsIntro}</p>
        <SymptomFields id="new-symptom" draft={draft} onChange={setDraft} />
        {showFeverCall && <FeverCallNow t={t} />}
        <TimeConfirm
          id="log-symptoms"
          buttonLabel={t.logSymptomsBtn}
          fieldLabel={t.noticedAt}
          confirmLabel={t.saveChanges}
          disabled={!read.ok && read.error === "empty"}
          validate={(d) => {
            if (d.getTime() > Date.now() + MIN) return t.futureTime;
            return read.ok ? null : draftError(read.error, draft.unit, t);
          }}
          onConfirm={(d) => {
            if (!read.ok) return;
            addCareLog({
              id: newId(),
              babyId,
              kind: "symptom",
              at: d.toISOString(),
              symptoms: read.symptoms,
              ...(read.temperature ? { temperature: read.temperature } : {}),
              ...(read.notes ? { notes: read.notes } : {}),
            });
            setDraft({ symptoms: [], tempText: "", unit: draft.unit, note: "" });
          }}
        />

        <div className="space-y-2 border-t pt-3">
          <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-muted-foreground">
            {fmt(t.symptomListTitle, { n: SYMPTOM_TIMELINE_DAYS })}
          </p>
          {byDay.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              {fmt(t.symptomListEmpty, { n: SYMPTOM_TIMELINE_DAYS })}
            </p>
          ) : (
            <div className="space-y-3">
              {byDay.map((day) => (
                <div key={day.key} className="space-y-1.5">
                  <p className="font-data text-xs font-medium">{dayLabel(day.at, locale)}</p>
                  <ul className="space-y-2">
                    {day.logs.map((l) => (
                      <SymptomRow key={l.id} log={l} onUpdate={updateCareLog} onDelete={deleteCareLog} />
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          )}
        </div>

        <p className="text-xs text-muted-foreground">
          {t.emergencySigns}{" "}
          <Link href="/safety" className="underline underline-offset-2">
            {t.emergencyLink}
          </Link>
        </p>
      </CardContent>
    </Card>
  );
}
