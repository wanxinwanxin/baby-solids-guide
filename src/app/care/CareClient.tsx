"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  useActiveBaby,
  useActiveCareLogs,
  useActiveSleepSessions,
  useHydrated,
  useIntervention,
  useModules,
} from "@/lib/hooks";
import { anyOn, CARE_MODULES } from "@/lib/modules";
import { ModuleOffNote } from "@/components/ModuleGate";
import { fmt, type Locale } from "@/lib/i18n/config";
import { useLocale, useMsgs } from "@/lib/i18n/LocaleProvider";
import { careMsgs } from "@/lib/i18n/messages/care";
import { datetimeMsgs } from "@/lib/i18n/messages/datetime";
import { interventionMsgs } from "@/lib/i18n/messages/intervention";
import { localIsoDate } from "@/lib/food-utils";
import { formatNursingSeconds, minutesText, nursingTotals } from "@/lib/care/nursing";
import { bottleMl, clockOn, morningWake, nearestWindow, nextFeed } from "@/lib/plan/engine";
import { dailySleep } from "@/lib/sleep/history";
import { formatDuration, formatTime } from "@/lib/sleep/model";
import { newId, useGuideStore } from "@/lib/storage/store";
import type {
  BottleMilk,
  BreastSide,
  CareLog,
  DiaperKind,
  FormulaUnit,
  PlanEventKind,
} from "@/lib/storage/types";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { DateTimeField } from "@/components/DateTimeField";
import { FeedHistory } from "@/components/FeedHistory";
import { useRecentDays } from "@/components/RecentDays";
import { FeedPlanBand } from "@/components/plan/FeedPlanBand";
import { SleepSessionRow } from "@/components/SleepSessionRow";
import { TimeConfirm } from "@/components/TimeConfirm";
import { cn } from "@/lib/utils";
import { BreastfeedCard } from "./BreastfeedCard";
import { NursingFields, readNursingDraft, type NursingDraft, type NursingError } from "./NursingFields";
import { SymptomRow, SymptomsCard } from "./SymptomsCard";

const MIN = 60 * 1000;
const ML_PRESETS = [60, 90, 120, 150, 180];
const OZ_PRESETS = [2, 3, 4, 5, 6];
const DIAPER_KINDS: DiaperKind[] = ["wet", "dirty", "mixed", "dry"];
const DIAPER_EMOJI: Record<DiaperKind, string> = {
  wet: "💧",
  dirty: "💩",
  mixed: "💧💩",
  dry: "✨",
};

/** Matches careLogSchema.notes. */
const NOTE_MAX = 500;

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

const localDateKey = (iso: string) => localIsoDate(new Date(iso));

const MILKS: BottleMilk[] = ["formula", "breast_milk"];

/** "360 ml" / "360 ml + 4 oz" — totals never mix units silently. */
function formatBottleTotal(logs: CareLog[]): string {
  const totals = new Map<FormulaUnit, number>();
  for (const l of logs) {
    if (l.kind !== "formula" || !l.amount) continue;
    totals.set(l.amount.unit, (totals.get(l.amount.unit) ?? 0) + l.amount.value);
  }
  return [...totals.entries()].map(([unit, v]) => `${Math.round(v * 10) / 10} ${unit}`).join(" + ");
}

type CareText = { [K in keyof typeof careMsgs]: string };

/** "left 12 min, right 8 min", first side first. A side with no time is left out. */
function nursingSides(log: CareLog, t: CareText, locale: Locale): string {
  const n = log.nursing;
  if (!n) return "—";
  const order: BreastSide[] = n.startSide === "right" ? ["right", "left"] : ["left", "right"];
  return order
    .filter((s) => (s === "left" ? n.leftSec : n.rightSec) > 0)
    .map((s) =>
      fmt(s === "left" ? t.breastSideLeft : t.breastSideRight, {
        dur: formatNursingSeconds(s === "left" ? n.leftSec : n.rightSec, locale),
      }),
    )
    .join(locale === "zh" ? "，" : ", ");
}

/** "3 breastfeeds · 45 min", or null on a day without one. */
function breastSummary(logs: CareLog[], t: CareText, locale: Locale): string | null {
  const n = nursingTotals(logs);
  if (n.count === 0) return null;
  return fmt(t.breastSummary, { n: n.count, dur: formatNursingSeconds(n.leftSec + n.rightSec, locale) });
}

/** One logged feed or diaper — journal row pattern (Edit pill, delete inside). */
function CareRow({
  log,
  kindLabels,
  onUpdate,
  onDelete,
}: {
  log: CareLog;
  kindLabels: Record<DiaperKind, string>;
  onUpdate: (id: string, patch: Partial<Omit<CareLog, "id" | "babyId">>) => void;
  onDelete: (id: string) => void;
}) {
  const locale = useLocale();
  const t = useMsgs(careMsgs);
  const dt = useMsgs(datetimeMsgs);
  const [editing, setEditing] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [editAt, setEditAt] = useState<Date | null>(null);
  const [editAmount, setEditAmount] = useState("");
  const [editUnit, setEditUnit] = useState<FormulaUnit>("ml");
  const [editKind, setEditKind] = useState<DiaperKind>("wet");
  const [editMilk, setEditMilk] = useState<BottleMilk>("formula");
  const [editNursing, setEditNursing] = useState<NursingDraft | null>(null);
  const [editNote, setEditNote] = useState("");
  const [error, setError] = useState<"time" | "amount" | NursingError | null>(null);

  const atMs = new Date(log.at).getTime();
  const amountText = log.amount ? `${log.amount.value} ${log.amount.unit}` : "—";
  const label =
    log.kind === "breast"
      ? fmt(t.breastEntry, { sides: nursingSides(log, t, locale) })
      : log.kind === "formula"
        ? fmt(log.milk === "breast_milk" ? t.breastMilkEntry : t.formulaEntry, { amount: amountText })
        : fmt(t.diaperEntry, { kind: kindLabels[log.diaper ?? "wet"] });
  const emoji =
    log.kind === "breast" ? "🤱" : log.kind === "formula" ? "🍼" : DIAPER_EMOJI[log.diaper ?? "wet"];
  const what =
    log.kind === "breast" ? t.breastTitle : log.kind === "formula" ? t.formulaTitle : t.diaperTitle;

  function startEditing() {
    setEditAt(new Date(log.at));
    setEditAmount(log.amount ? String(log.amount.value) : "");
    setEditUnit(log.amount?.unit ?? "ml");
    setEditKind(log.diaper ?? "wet");
    setEditMilk(log.milk ?? "formula");
    setEditNursing(
      log.nursing
        ? {
            leftText: minutesText(log.nursing.leftSec),
            rightText: minutesText(log.nursing.rightSec),
            leftSec: log.nursing.leftSec,
            rightSec: log.nursing.rightSec,
            startSide: log.nursing.startSide ?? null,
          }
        : null,
    );
    setEditNote(log.notes ?? "");
    setConfirmingDelete(false);
    setError(null);
    setEditing(true);
  }

  function saveEdits() {
    if (!editAt) {
      setError("time");
      return;
    }
    const notes = editNote.trim().slice(0, NOTE_MAX) || undefined;
    if (log.kind === "breast") {
      const read = editNursing ? readNursingDraft(editNursing) : null;
      if (!read || !read.ok) {
        setError(read && !read.ok ? read.error : "needsTime");
        return;
      }
      onUpdate(log.id, { at: editAt.toISOString(), nursing: read.nursing, notes });
    } else if (log.kind === "formula") {
      const value = Number(editAmount);
      if (!Number.isFinite(value) || value <= 0 || value > 2000) {
        setError("amount");
        return;
      }
      onUpdate(log.id, { at: editAt.toISOString(), amount: { value, unit: editUnit }, milk: editMilk, notes });
    } else {
      onUpdate(log.id, { at: editAt.toISOString(), diaper: editKind, notes });
    }
    setEditing(false);
  }

  return (
    <li className="rounded-xl border px-4 py-2.5">
      <div className="flex items-center justify-between gap-3">
        <span className="text-sm">
          <span className="font-data">{formatTime(atMs, locale)}</span>
          <span aria-hidden="true" className="mx-2">
            {emoji}
          </span>
          {label}
        </span>
        <button
          type="button"
          onClick={editing ? () => setEditing(false) : startEditing}
          aria-expanded={editing}
          aria-label={fmt(t.editAria, { what, time: formatTime(atMs, locale) })}
          className="inline-flex min-h-9 shrink-0 items-center rounded-full border px-3 text-xs font-medium text-muted-foreground hover:border-primary/60 hover:text-foreground"
        >
          {editing ? t.cancel : t.editEntry}
        </button>
      </div>

      {log.notes && !editing && (
        <p className="mt-1 whitespace-pre-wrap text-xs text-muted-foreground">{log.notes}</p>
      )}

      {editing && (
        <div className="mt-3 space-y-3 border-t pt-3">
          <div className="flex flex-wrap items-end gap-4">
            <DateTimeField
              id={`edit-${log.id}-at`}
              label={log.kind === "breast" ? t.startedAt : log.kind === "formula" ? t.fedAt : t.changedAt}
              initial={editAt}
              onChange={setEditAt}
            />
            {log.kind === "breast" ? (
              editNursing && (
                <NursingFields id={`edit-${log.id}`} draft={editNursing} onChange={setEditNursing} />
              )
            ) : log.kind === "formula" ? (
              <div className="flex items-end gap-2">
                <div className="space-y-0.5">
                  <label
                    htmlFor={`edit-${log.id}-amount`}
                    className="block text-[11px] text-muted-foreground"
                  >
                    {t.amountLabel}
                  </label>
                  <Input
                    id={`edit-${log.id}-amount`}
                    type="number"
                    inputMode="decimal"
                    min={1}
                    value={editAmount}
                    onChange={(e) => setEditAmount(e.target.value)}
                    className="w-24"
                  />
                </div>
                {(["ml", "oz"] as const).map((u) => (
                  <Chip key={u} active={editUnit === u} onClick={() => setEditUnit(u)}>
                    {u}
                  </Chip>
                ))}
                {MILKS.map((m) => (
                  <Chip key={m} active={editMilk === m} onClick={() => setEditMilk(m)}>
                    {m === "breast_milk" ? t.milkBreast : t.milkFormula}
                  </Chip>
                ))}
              </div>
            ) : (
              <div className="flex flex-wrap gap-2">
                {DIAPER_KINDS.map((k) => (
                  <Chip key={k} active={editKind === k} onClick={() => setEditKind(k)}>
                    {kindLabels[k]}
                  </Chip>
                ))}
              </div>
            )}
          </div>
          <div className="space-y-0.5">
            <label htmlFor={`edit-${log.id}-note`} className="block text-[11px] text-muted-foreground">
              {t.noteLabel}
            </label>
            <Textarea
              id={`edit-${log.id}-note`}
              rows={2}
              maxLength={NOTE_MAX}
              placeholder={t.notePlaceholder}
              value={editNote}
              onChange={(e) => setEditNote(e.target.value)}
            />
          </div>
          {error && (
            <p className="text-sm text-destructive">
              {error === "amount"
                ? t.amountInvalid
                : error === "needsTime"
                  ? t.feedNeedsTime
                  : error === "tooLong"
                    ? t.feedSideTooLong
                    : dt.timeInvalid}
            </p>
          )}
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

/** An intervention-mode moment in the day list — read-only, quiet. */
function EventRow({ log }: { log: CareLog }) {
  const locale = useLocale();
  const iv = useMsgs(interventionMsgs);
  const text: Record<PlanEventKind, string> = {
    fussy: iv.eventFussy,
    nap_skipped: iv.eventNapSkipped,
    night_resettled: fmt(iv.eventNightResettled, { n: log.settleMinutes ?? 0 }),
    off_day: iv.eventOffDay,
  };
  return (
    <li className="rounded-xl border border-dashed px-4 py-2 text-sm text-muted-foreground">
      <span className="font-data">{formatTime(new Date(log.at).getTime(), locale)}</span>
      <span className="mx-2">·</span>
      {log.event ? text[log.event] : ""}
    </li>
  );
}

export function CareClient() {
  const hydrated = useHydrated();
  const baby = useActiveBaby();
  const locale = useLocale();
  const t = useMsgs(careMsgs);
  // The trackers the family turned off leave this page (design/modules.md);
  // the day lists below keep every past entry.
  const modules = useModules();

  const iv = useMsgs(interventionMsgs);
  const careLogs = useActiveCareLogs();
  const sleepSessions = useActiveSleepSessions();
  const addCareLog = useGuideStore((s) => s.addCareLog);
  const updateCareLog = useGuideStore((s) => s.updateCareLog);
  const deleteCareLog = useGuideStore((s) => s.deleteCareLog);

  const plan = useIntervention();

  const [unit, setUnit] = useState<FormulaUnit>("ml");
  const [amount, setAmount] = useState<number | null>(null);
  const [customText, setCustomText] = useState("");
  const [note, setNote] = useState("");
  const [diaperNote, setDiaperNote] = useState("");
  const [diaperKind, setDiaperKind] = useState<DiaperKind | null>(null);
  // Null until the parent picks: then a bottle defaults to what the last one held.
  const [milkChoice, setMilkChoice] = useState<BottleMilk | null>(null);

  // The log button's picker links to a card by hash (/care#breast). The
  // cards render only after hydration, after the browser looked for the id.
  const babyId = baby?.id;
  useEffect(() => {
    if (!hydrated || !babyId) return;
    const id = window.location.hash.slice(1);
    if (id) document.getElementById(id)?.scrollIntoView({ block: "start" });
  }, [hydrated, babyId]);

  // The plan band counts down, so re-read the clock periodically.
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 30 * 1000);
    return () => clearInterval(id);
  }, []);

  const kindLabels: Record<DiaperKind, string> = useMemo(
    () => ({ wet: t.kindWet, dirty: t.kindDirty, mixed: t.kindMixed, dry: t.kindDry }),
    [t],
  );

  const todayKey = localDateKey(now.toISOString());
  const todayLogs = careLogs
    .filter((l) => localDateKey(l.at) === todayKey)
    .sort((a, b) => new Date(a.at).getTime() - new Date(b.at).getTime());
  // The first bottle follows the real morning wake, not its usual clock.
  const morningWakeMs = plan ? morningWake(sleepSessions, now, plan.dayStartAt).nightEnd : null;
  const feed = plan ? nextFeed(plan, careLogs, now, morningWakeMs) : null;


  // Previous days, newest first — bottles, diapers, and sleep in one line
  // per day, which is the "one place" a grandparent actually wants. Sleep
  // minutes come from dailySleep, which clips a midnight-crossing session to
  // each day it touches — the same math as /sleep history, so the two pages
  // report the same daily totals.
  const recentDays = useMemo(() => {
    const byDay = new Map<string, { at: number; logs: CareLog[]; sleepMin: number }>();
    const dayOf = (key: string) => {
      if (!byDay.has(key)) {
        const [y, m, d] = key.split("-").map(Number);
        byDay.set(key, { at: new Date(y, m - 1, d, 12).getTime(), logs: [], sleepMin: 0 });
      }
      return byDay.get(key)!;
    };
    for (const l of careLogs) dayOf(localDateKey(l.at)).logs.push(l);
    for (const d of dailySleep(sleepSessions, new Date(), 30)) {
      dayOf(d.dateIso).sleepMin = d.totalMinutes;
    }
    return [...byDay.entries()]
      .filter(([key]) => key !== todayKey)
      .sort((a, b) => b[1].at - a[1].at)
      .slice(0, 30);
  }, [careLogs, sleepSessions, todayKey]);

  // Historical averages over complete days only (today is still being
  // written), so the number is stable all day and comparable day to day.
  const averages = useMemo(() => {
    const days = recentDays.slice(0, 14);
    if (days.length === 0) return null;
    let bottles = 0;
    let ml = 0;
    let diapers = 0;
    let feeds = 0;
    let feedSec = 0;
    for (const [, day] of days) {
      for (const l of day.logs) {
        if (l.kind === "formula") {
          bottles += 1;
          ml += bottleMl(l);
        } else if (l.kind === "diaper") diapers += 1;
        else if (l.kind === "breast" && l.nursing) {
          feeds += 1;
          feedSec += l.nursing.leftSec + l.nursing.rightSec;
        }
      }
    }
    const n = days.length;
    return {
      n,
      bottles: Math.round((bottles / n) * 10) / 10,
      ml: Math.round(ml / n),
      diapers: Math.round((diapers / n) * 10) / 10,
      feeds: Math.round((feeds / n) * 10) / 10,
      feedSec: feedSec / n,
    };
  }, [recentDays]);

  const { visible: shownDays, toggle: moreDays } = useRecentDays(recentDays);

  // Every sleep that touches a given local day, oldest first — the detail
  // behind the one-line sleep total when a day is opened.
  const sleepOnDay = (key: string) =>
    sleepSessions
      .filter((s) => localDateKey(s.start) === key || (s.end && localDateKey(s.end) === key))
      .sort((a, b) => new Date(a.start).getTime() - new Date(b.start).getTime());

  if (!hydrated) return null;

  if (!baby) {
    return (
      <div className="mx-auto max-w-md pt-10">
        <Alert>
          <AlertTitle>{t.setupTitle}</AlertTitle>
          <AlertDescription>
            {t.setupBody}{" "}
            <Link href="/onboarding" className="underline underline-offset-2">
              {t.startOnboarding}
            </Link>
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  if (!anyOn(modules, CARE_MODULES)) {
    return (
      <div className="mx-auto max-w-2xl space-y-6">
        <h1 className="text-2xl font-bold">{t.heading}</h1>
        <ModuleOffNote modules={CARE_MODULES} />
      </div>
    );
  }

  const basePresets = unit === "ml" ? ML_PRESETS : OZ_PRESETS;
  const planTarget = feed && feed.state !== "done" && unit === "ml" ? feed.targetMl : null;
  const presets =
    planTarget !== null && !basePresets.includes(planTarget)
      ? [...basePresets, planTarget].sort((a, b) => a - b)
      : basePresets;
  const notFuture = (d: Date) => (d.getTime() > Date.now() + MIN ? t.futureTime : null);

  const dayLabel = (at: number) =>
    new Intl.DateTimeFormat(locale === "zh" ? "zh-CN" : "en-US", {
      weekday: "short",
      month: "short",
      day: "numeric",
    }).format(new Date(at));

  const daySummary = (logs: CareLog[], sleepMin: number): string => {
    const parts: string[] = [];
    const breast = breastSummary(logs, t, locale);
    if (breast) parts.push(breast);
    const bottles = logs.filter((l) => l.kind === "formula");
    const diapers = logs.filter((l) => l.kind === "diaper");
    if (bottles.length > 0) {
      parts.push(fmt(t.bottleSummary, { n: bottles.length, total: formatBottleTotal(bottles) }));
    }
    if (diapers.length > 0) parts.push(fmt(t.diaperSummary, { n: diapers.length }));
    const symptoms = logs.filter((l) => l.kind === "symptom");
    if (symptoms.length > 0) parts.push(fmt(t.symptomSummary, { n: symptoms.length }));
    if (sleepMin > 0) parts.push(fmt(t.sleepSummary, { dur: formatDuration(sleepMin, locale) }));
    return parts.join(" · ");
  };

  /** One row of a day list: a plan moment, a symptom entry, or a feed or diaper. */
  const logRow = (l: CareLog) =>
    l.kind === "event" ? (
      <EventRow key={l.id} log={l} />
    ) : l.kind === "symptom" ? (
      <SymptomRow key={l.id} log={l} onUpdate={updateCareLog} onDelete={deleteCareLog} />
    ) : (
      <CareRow key={l.id} log={l} kindLabels={kindLabels} onUpdate={updateCareLog} onDelete={deleteCareLog} />
    );

  const todayBottles = todayLogs.filter((l) => l.kind === "formula");
  const todayDiapers = todayLogs.filter((l) => l.kind === "diaper");
  const todaySymptoms = todayLogs.filter((l) => l.kind === "symptom");
  const lastBottle = careLogs
    .filter((l) => l.kind === "formula")
    .reduce<CareLog | null>((a, l) => (!a || l.at > a.at ? l : a), null);
  const milk: BottleMilk = milkChoice ?? lastBottle?.milk ?? "formula";

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-bold">{t.heading}</h1>
        <p className="text-muted-foreground">{t.intro}</p>
      </div>

      {plan && (
        <FeedPlanBand plan={plan} careLogs={careLogs} babyId={baby.id} now={now} morningWakeMs={morningWakeMs} />
      )}

      {modules.has("breastfeeding") && (
        <BreastfeedCard babyId={baby.id} careLogs={careLogs} todayLogs={todayLogs} now={now} />
      )}

      {modules.has("bottles") && (
        <Card id="bottle" className="scroll-mt-20">
          <CardHeader>
            <CardTitle>{t.formulaTitle}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex flex-wrap items-center gap-2" role="group" aria-label={t.milkLabel}>
              <span className="text-sm font-medium">{t.milkLabel}</span>
              {MILKS.map((m) => (
                <Chip key={m} active={milk === m} onClick={() => setMilkChoice(m)}>
                  {m === "breast_milk" ? t.milkBreast : t.milkFormula}
                </Chip>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-medium">{t.amountLabel}</span>
              {(["ml", "oz"] as const).map((u) => (
                <Chip
                  key={u}
                  active={unit === u}
                  onClick={() => {
                    setUnit(u);
                    setAmount(null);
                    setCustomText("");
                  }}
                >
                  {u}
                </Chip>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {presets.map((v) => (
                <Chip
                  key={v}
                  active={amount === v && customText === ""}
                  onClick={() => {
                    setAmount(v);
                    setCustomText("");
                  }}
                >
                  {v === planTarget ? fmt(iv.planTargetChip, { ml: v }) : `${v} ${unit}`}
                </Chip>
              ))}
              <Input
                type="number"
                inputMode="decimal"
                min={1}
                aria-label={t.customAmount}
                placeholder={t.customAmount}
                value={customText}
                onChange={(e) => {
                  setCustomText(e.target.value);
                  const v = Number(e.target.value);
                  setAmount(Number.isFinite(v) && v > 0 && v <= 2000 ? v : null);
                }}
                className="w-28"
              />
            </div>
            <Textarea
              aria-label={t.noteLabel}
              rows={2}
              maxLength={NOTE_MAX}
              placeholder={t.notePlaceholder}
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
            <TimeConfirm
              id="log-bottle"
              buttonLabel={t.logBottleBtn}
              fieldLabel={t.fedAt}
              confirmLabel={t.saveChanges}
              disabled={amount === null}
              validate={notFuture}
              onConfirm={(d) => {
                if (amount === null) return;
                // In intervention mode, freeze which window this bottle answers
                // and the target it is measured against.
                const wi = plan ? nearestWindow(plan.feedWindows, d.getTime()) : -1;
                const stamp =
                  plan && wi >= 0
                    ? {
                        plan: {
                          windowAt: new Date(clockOn(d, plan.feedWindows[wi].at)).toISOString(),
                          targetMl: plan.feedWindows[wi].ml,
                        },
                      }
                    : {};
                addCareLog({
                  id: newId(),
                  babyId: baby.id,
                  kind: "formula",
                  at: d.toISOString(),
                  amount: { value: amount, unit },
                  milk,
                  ...(note.trim() ? { notes: note.trim().slice(0, NOTE_MAX) } : {}),
                  ...stamp,
                });
                setNote("");
              }}
            />
          </CardContent>
        </Card>
      )}

      {modules.has("diapers") && (
        <Card id="diaper" className="scroll-mt-20">
          <CardHeader>
            <CardTitle>{t.diaperTitle}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex flex-wrap gap-2">
              {DIAPER_KINDS.map((k) => (
                <Chip key={k} active={diaperKind === k} onClick={() => setDiaperKind(k)}>
                  <span aria-hidden="true" className="mr-1">
                    {DIAPER_EMOJI[k]}
                  </span>
                  {kindLabels[k]}
                </Chip>
              ))}
            </div>
            <Textarea
              aria-label={t.noteLabel}
              rows={2}
              maxLength={NOTE_MAX}
              placeholder={t.diaperNotePlaceholder}
              value={diaperNote}
              onChange={(e) => setDiaperNote(e.target.value)}
            />
            <TimeConfirm
              id="log-diaper"
              buttonLabel={t.logDiaperBtn}
              fieldLabel={t.changedAt}
              confirmLabel={t.saveChanges}
              disabled={diaperKind === null}
              validate={notFuture}
              onConfirm={(d) => {
                if (!diaperKind) return;
                addCareLog({
                  id: newId(),
                  babyId: baby.id,
                  kind: "diaper",
                  at: d.toISOString(),
                  diaper: diaperKind,
                  ...(diaperNote.trim() ? { notes: diaperNote.trim().slice(0, NOTE_MAX) } : {}),
                });
                setDiaperNote("");
              }}
            />
          </CardContent>
        </Card>
      )}

      {modules.has("symptoms") && (
        <SymptomsCard babyId={baby.id} birthDate={baby.birthDate} careLogs={careLogs} now={now} />
      )}

      <Card>
        <CardHeader>
          <CardTitle>{t.todayTitle}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {todayLogs.length === 0 ? (
            <p className="text-sm text-muted-foreground">{t.todayEmpty}</p>
          ) : (
            <>
              <ul className="space-y-2">{todayLogs.map(logRow)}</ul>
              <p className="text-sm text-muted-foreground">
                {[
                  breastSummary(todayLogs, t, locale),
                  todayBottles.length > 0
                    ? fmt(t.bottleSummary, {
                        n: todayBottles.length,
                        total: formatBottleTotal(todayBottles),
                      })
                    : null,
                  todayDiapers.length > 0
                    ? fmt(t.diaperSummary, { n: todayDiapers.length })
                    : null,
                  todaySymptoms.length > 0
                    ? fmt(t.symptomSummary, { n: todaySymptoms.length })
                    : null,
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </p>
            </>
          )}
        </CardContent>
      </Card>

      {modules.has("bottles") && <FeedHistory />}

      <Card>
        <CardHeader>
          <CardTitle>{t.recentTitle}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {recentDays.length === 0 ? (
            <p className="text-sm text-muted-foreground">{t.recentEmpty}</p>
          ) : (
            <>
              {averages && (
                <p className="text-sm">
                  {averages.bottles > 0 || averages.feeds === 0
                    ? fmt(t.recentAverages, {
                        n: averages.n,
                        bottles: averages.bottles,
                        ml: averages.ml,
                        diapers: averages.diapers,
                      })
                    : fmt(t.recentAveragesNoBottles, { n: averages.n, diapers: averages.diapers })}
                  {averages.feeds > 0 &&
                    `${locale === "zh" ? "" : " "}${fmt(t.recentAveragesBreast, {
                      feeds: averages.feeds,
                      dur: formatNursingSeconds(averages.feedSec, locale),
                    })}`}
                </p>
              )}
              <p className="text-xs text-muted-foreground">{t.recentHint}</p>
              <ul className="space-y-1 text-sm">
                {shownDays.map(([key, day]) => {
                  const dayLogs = [...day.logs].sort(
                    (a, b) => new Date(a.at).getTime() - new Date(b.at).getTime(),
                  );
                  const sleeps = sleepOnDay(key);
                  return (
                    <li key={key}>
                      <details className="group rounded-xl border">
                        <summary className="flex cursor-pointer flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5 px-3 py-2 marker:content-none [&::-webkit-details-marker]:hidden">
                          <span className="font-data font-medium">{dayLabel(day.at)}</span>
                          <span className="text-muted-foreground">{daySummary(day.logs, day.sleepMin)}</span>
                        </summary>
                        <div className="space-y-3 border-t px-3 py-3">
                          {dayLogs.length === 0 ? (
                            <p className="text-xs text-muted-foreground">{t.dayNoCare}</p>
                          ) : (
                            <ul className="space-y-2">{dayLogs.map(logRow)}</ul>
                          )}
                          {sleeps.length > 0 && (
                            <div className="space-y-1">
                              <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-muted-foreground">
                                {t.daySleepTitle}
                              </p>
                              <ul className="space-y-2">
                                {sleeps.map((s) => (
                                  <SleepSessionRow key={s.id} session={s} nowMs={now.getTime()} icon="🌙" />
                                ))}
                              </ul>
                            </div>
                          )}
                        </div>
                      </details>
                    </li>
                  );
                })}
              </ul>
              {moreDays}
            </>
          )}
        </CardContent>
      </Card>

      <p className="text-xs text-muted-foreground">{t.syncNote}</p>
    </div>
  );
}
