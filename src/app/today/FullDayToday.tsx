"use client";

import Link from "next/link";
import { useMemo, useState, type ReactNode } from "react";
import type { Food } from "@/content-schema/food";
import { calendarDaysBetween, correctedAgeMonths } from "@/lib/age";
import { bandForAge, type ScoredFood } from "@/lib/engine";
import {
  useActiveActivityLogs,
  useActiveCareLogs,
  useActiveLogs,
  useActiveSleepSessions,
  useIntervention,
  useModules,
} from "@/lib/hooks";
import { widgetOn } from "@/lib/modules";
import { formatNursingSeconds, nursingTotals } from "@/lib/care/nursing";
import { recentSymptomLogs } from "@/lib/care/symptoms";
import { useSymptomEntryText } from "@/lib/care/use-symptom-text";
import { fmt } from "@/lib/i18n/config";
import { useLocale, useMsgs } from "@/lib/i18n/LocaleProvider";
import { ACTIVITY_EMOJI } from "@/lib/i18n/messages/activities";
import { fullDayMsgs } from "@/lib/i18n/messages/full-day";
import { interventionMsgs } from "@/lib/i18n/messages/intervention";
import { morningWake, nextFeed, nextSleep, planEvents } from "@/lib/plan/engine";
import { INTRO_SPACING_DAYS, offPlanFoods, type PlanProgress } from "@/lib/plan-progress";
import { dailySleep } from "@/lib/sleep/history";
import { formatDuration, formatTime, openSession, predictNextSleep } from "@/lib/sleep/model";
import { useSleepStore } from "@/lib/sleep/store";
import { newId, useGuideStore } from "@/lib/storage/store";
import type { ActivityId, BabyProfile, FormulaUnit, Plan } from "@/lib/storage/types";
import { localIsoDate, todayIso } from "@/lib/food-utils";
import {
  layoutBlocks,
  normalizeTodayLayout,
  type TodayWidgetId,
} from "@/lib/today-layout";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { SwipeToComplete } from "@/components/SwipeToComplete";
import { DayProgress } from "./DayProgress";
import { TodayLayoutEditor } from "./TodayLayoutEditor";

/** dismissedNotices key for the one-time "choose your cards" tip. */
const LAYOUT_TIP_KEY = "tip:today-layout";

/**
 * The Today screen in Full day view: one whole-day dashboard where solids,
 * formula, diapers, sleep, and reading sit side by side. The "to do today"
 * list is swipe-to-complete — swiping a food logs it eaten, swiping the
 * reading habit marks it done. Everything else is composed from data the app
 * already keeps, so nothing new is stored except the device-local habit.
 *
 * The list reads as the plan, in this order: the plan's own step (or a nudge
 * to build a plan), the familiar foods that fill the tray around it, then
 * the reading habit. A parent wrote in that the old list "was not aligned
 * with our plan": the plan step sat unlabeled among variety picks, and the
 * plan's silence during an observation window looked like the list ignoring
 * the plan altogether.
 *
 * Each device chooses which cards show and in what order (2026-10-28
 * feedback; design/today-widgets.md). The page builds every card, then
 * renders the visible ones in the saved order.
 */

/** A to-do row that is a link, not a swipe: the action lives on another page. */
function LinkRow({ href, title, body }: { href: string; title: string; body: string }) {
  return (
    <Link
      href={href}
      className="block rounded-xl border border-primary/40 bg-secondary/30 px-4 py-3 hover:border-primary/70"
    >
      <span className="text-[15px] font-medium">{title}</span>
      <span className="block text-xs text-muted-foreground">{body}</span>
    </Link>
  );
}

/** Distinct off-plan foods before the list nudges toward a re-suggest. */
const OFF_PLAN_NUDGE = 3;

function StatCard({
  icon,
  title,
  value,
  sub,
  href,
  linkLabel,
}: {
  /** A glyph beside the title, so the grid reads at a glance. */
  icon: string;
  title: string;
  value: string;
  sub?: string;
  href: string;
  linkLabel: string;
}) {
  return (
    <Card>
      <CardContent className="space-y-1 p-4">
        <p className="flex items-center gap-1.5 font-data text-[11px] uppercase tracking-[0.1em] text-muted-foreground">
          <span aria-hidden="true" className="text-base leading-none">
            {icon}
          </span>
          {title}
        </p>
        <p className="text-lg font-bold">{value}</p>
        {sub && <p className="text-xs text-muted-foreground">{sub}</p>}
        <Link
          href={href}
          className="inline-block pt-1 text-xs text-primary underline underline-offset-2"
        >
          {linkLabel}
        </Link>
      </CardContent>
    </Card>
  );
}

export function FullDayToday({
  baby,
  picks,
  foodBySlug,
  foodPlan,
  progress,
}: {
  baby: BabyProfile;
  picks: ScoredFood[];
  foodBySlug: Map<string, Food>;
  /** The saved food plan, null when the family has none. */
  foodPlan: Plan | null;
  /** Where that plan stands today (engine output), null without a plan. */
  progress: PlanProgress | null;
}) {
  const locale = useLocale();
  const t = useMsgs(fullDayMsgs);
  const iv = useMsgs(interventionMsgs);
  const plan = useIntervention();
  const logs = useActiveLogs();
  const careLogs = useActiveCareLogs();
  const sleepSessions = useActiveSleepSessions();
  const addLog = useGuideStore((s) => s.addLog);
  const wakeAnchors = useSleepStore((s) => s.wakeAnchors);
  const activityLogs = useActiveActivityLogs();
  const savedLayout = useGuideStore((s) => s.todayLayout);
  const setTodayLayout = useGuideStore((s) => s.setTodayLayout);
  const tipSeen = useGuideStore((s) => s.dismissedNotices.includes(LAYOUT_TIP_KEY));
  const dismissNotice = useGuideStore((s) => s.dismissNotice);
  const [editing, setEditing] = useState(false);
  const layout = useMemo(() => normalizeTodayLayout(savedLayout), [savedLayout]);
  // A card of a module the family turned off neither shows nor appears in
  // the editor; it keeps its saved place for when the module comes back.
  const modules = useModules();
  const available = (id: TodayWidgetId) => widgetOn(modules, id);
  const breastOn = modules.has("breastfeeding");
  const bottlesOn = modules.has("bottles");

  const now = useMemo(() => new Date(), []);
  const today = todayIso();
  const dateLocale = locale === "zh" ? "zh-CN" : undefined;
  const dateLabel = now.toLocaleDateString(dateLocale, {
    weekday: "long",
    month: "short",
    day: "numeric",
  });

  const eatenToday = useMemo(() => {
    const s = new Set<string>();
    for (const l of logs) if (l.date === today) s.add(l.foodSlug);
    return s;
  }, [logs, today]);

  // The actual foods fed today, in the order logged — so the Solids card
  // shows what was eaten, not just a count.
  const eatenNames = useMemo(() => {
    const seen = new Set<string>();
    const names: string[] = [];
    for (const l of logs) {
      if (l.date !== today || seen.has(l.foodSlug)) continue;
      seen.add(l.foodSlug);
      names.push(l.customFoodName ?? foodBySlug.get(l.foodSlug)?.name ?? l.foodSlug);
    }
    return names;
  }, [logs, today, foodBySlug]);

  const everEaten = useMemo(() => {
    const s = new Set<string>();
    for (const l of logs) if (l.amountEaten !== "none") s.add(l.foodSlug);
    return s;
  }, [logs]);

  // The plan's one step for today: the food whose turn it is, or the last
  // introduction while it is still inside its observation window.
  const hasPlan = !!progress && progress.total > 0;
  const planStep = hasPlan ? (progress.now ?? progress.watching) : null;
  const planSlug = planStep && !eatenToday.has(planStep.foodSlug) ? planStep.foodSlug : null;
  const planStepIndex = planStep ? progress!.steps.indexOf(planStep) + 1 : 0;
  const watchDay = planStep?.offeredOn
    ? Math.min(INTRO_SPACING_DAYS, calendarDaysBetween(planStep.offeredOn, now) + 1)
    : 0;
  const offPlan = useMemo(
    () => (hasPlan ? offPlanFoods(foodPlan, logs) : []),
    [hasPlan, foodPlan, logs],
  );

  const toTry = useMemo(
    () =>
      picks
        .filter((p) => !eatenToday.has(p.slug) && p.slug !== planSlug)
        .slice(0, planSlug ? 3 : 4),
    [picks, eatenToday, planSlug],
  );
  const otherActivitiesToday = activityLogs.filter((a) => a.date === today);

  // Sleep today + next window (mirrors the /sleep page logic).
  const open = useMemo(() => openSession(sleepSessions), [sleepSessions]);
  const ageMonths = correctedAgeMonths(baby, now);
  const sleepMinToday = useMemo(() => {
    const row = dailySleep(sleepSessions, now, 2).find((d) => d.dateIso === today);
    return row?.totalMinutes ?? 0;
  }, [sleepSessions, now, today]);
  const prediction = useMemo(
    () =>
      open
        ? null
        : predictNextSleep({ sessions: sleepSessions, ageMonths, now, wakeAnchor: wakeAnchors[baby.id] }),
    [open, sleepSessions, ageMonths, now, wakeAnchors, baby.id],
  );

  // Intervention mode: the plan's next step rides the sleep and formula tiles.
  const planSleep = useMemo(
    () => (plan ? nextSleep(plan, sleepSessions, planEvents(careLogs), now, prediction) : null),
    [plan, sleepSessions, careLogs, now, prediction],
  );
  const morningWakeMs = useMemo(
    () => (plan ? morningWake(sleepSessions, now, plan.dayStartAt).nightEnd : null),
    [plan, sleepSessions, now],
  );
  const planFeed = useMemo(
    () => (plan ? nextFeed(plan, careLogs, now, morningWakeMs) : null),
    [plan, careLogs, now, morningWakeMs],
  );
  const planSleepLine =
    planSleep?.kind === "asleep"
      ? fmt(iv.tileWakeBy, { time: formatTime(planSleep.wakeBy, locale) })
      : planSleep?.kind === "nap"
        ? fmt(iv.tilePutDown, { time: formatTime(planSleep.windowStart, locale) })
        : planSleep?.kind === "bedtime"
          ? fmt(iv.tilePutDown, { time: formatTime(planSleep.at, locale) })
          : planSleep?.kind === "early"
            ? iv.earlyTitle
            : null;
  const planFeedLine =
    planFeed && planFeed.state !== "done"
      ? fmt(iv.tileNextBottle, { time: formatTime(planFeed.windowAt, locale), ml: planFeed.targetMl })
      : null;

  // Care tallies for today. `at` is a UTC ISO datetime, so compare LOCAL
  // calendar dates — a UTC slice drops evening logs in western timezones.
  const careToday = useMemo(
    () => careLogs.filter((c) => localIsoDate(new Date(c.at)) === today),
    [careLogs, today],
  );
  const bottles = useMemo(() => careToday.filter((c) => c.kind === "formula"), [careToday]);
  const breastToday = useMemo(() => nursingTotals(careToday), [careToday]);
  const diapers = useMemo(() => careToday.filter((c) => c.kind === "diaper"), [careToday]);
  const bottleTotals = useMemo(() => {
    const m = new Map<FormulaUnit, number>();
    for (const b of bottles) if (b.amount) m.set(b.amount.unit, (m.get(b.amount.unit) ?? 0) + b.amount.value);
    return [...m.entries()].map(([unit, v]) => `${Math.round(v * 10) / 10} ${unit}`).join(" + ");
  }, [bottles]);
  // Symptoms: the latest entry of the last two weeks, so an illness that
  // started yesterday still shows this morning.
  const recentSymptoms = useMemo(() => recentSymptomLogs(careLogs, now), [careLogs, now]);
  const symptomsToday = careToday.filter((c) => c.kind === "symptom").length;
  const symptomText = useSymptomEntryText();
  const latestSymptom = recentSymptoms[0];

  const logEaten = (pick: Pick<ScoredFood, "slug" | "suggestedBand">) => {
    addLog({
      id: newId(),
      babyId: baby.id,
      foodSlug: pick.slug,
      date: today,
      prepBandUsed: pick.suggestedBand,
      amountEaten: "some",
      enjoyment: "neutral",
      gagging: false,
      symptoms: [],
    });
  };

  const eatenCount = eatenToday.size;

  const cards: Record<TodayWidgetId, ReactNode> = {
    progress: (
      <DayProgress
        solidsDone={planStep ? eatenToday.has(planStep.foodSlug) : eatenToday.size > 0}
        solidsLabel={
          planStep
            ? fmt(t.progressPlanFood, { food: foodBySlug.get(planStep.foodSlug)?.name ?? planStep.foodSlug })
            : t.progressSolids
        }
        activities={otherActivitiesToday.length}
      />
    ),
    // To do today — swipe to complete.
    todo: (
      <section className="space-y-2">
        <div className="flex items-baseline justify-between">
          <h2 className="text-sm font-semibold">{t.toDoTitle}</h2>
          <span className="text-xs text-muted-foreground">{t.toDoHint}</span>
        </div>
        {!hasPlan && (
          <LinkRow
            href="/plan"
            title={fmt(t.noPlanRow, { name: baby.nickname })}
            body={t.noPlanRowBody}
          />
        )}
        {hasPlan && offPlan.length >= OFF_PLAN_NUDGE && (
          <LinkRow
            href="/plan"
            title={fmt(t.offPlanRow, { n: offPlan.length })}
            body={fmt(t.offPlanRowBody, { name: baby.nickname })}
          />
        )}
        {!planSlug && toTry.length === 0 ? (
          <p className="rounded-xl border bg-card px-4 py-3 text-sm text-muted-foreground">
            {t.allCaughtUp}
          </p>
        ) : (
          <div className="space-y-2">
            {planSlug && planStep && (
              <SwipeToComplete
                key={planSlug}
                onComplete={() =>
                  logEaten({
                    slug: planSlug,
                    suggestedBand:
                      picks.find((p) => p.slug === planSlug)?.suggestedBand ??
                      bandForAge(foodBySlug.get(planSlug)!, ageMonths),
                  })
                }
                completeLabel={t.markEaten}
              >
                <div className="px-4 py-3">
                  <span className="text-[15px] font-medium">
                    {fmt(planStep.offeredOn ? t.offerAgain : t.tryFood, {
                      food: foodBySlug.get(planSlug)?.name ?? planSlug,
                    })}
                  </span>
                  <span className="block text-xs text-muted-foreground">
                    {planStep.offeredOn
                      ? fmt(t.planWatching, { day: watchDay, days: INTRO_SPACING_DAYS })
                      : fmt(t.planStep, { k: planStepIndex, total: progress!.total })}
                  </span>
                </div>
              </SwipeToComplete>
            )}
            {toTry.map((p) => (
              <SwipeToComplete
                key={p.slug}
                onComplete={() => logEaten(p)}
                completeLabel={t.markEaten}
              >
                <div className="px-4 py-3">
                  <span className="text-[15px] font-medium">
                    {fmt(everEaten.has(p.slug) ? t.keepOffering : t.tryFood, {
                      food: foodBySlug.get(p.slug)?.name ?? p.name,
                    })}
                  </span>
                  <span className="block text-xs text-muted-foreground">{p.reason}</span>
                </div>
              </SwipeToComplete>
            ))}
          </div>
        )}
      </section>
    ),
    solids: (
      <StatCard
        icon="🥄"
        title={t.solidsTitle}
        value={eatenCount > 0 ? eatenNames.join(" · ") : t.noneYet}
        sub={eatenCount > 0 ? fmt(t.solidsEaten, { n: eatenCount }) : undefined}
        href="/log"
        linkLabel={t.logFood}
      />
    ),
    sleep: (
      <StatCard
        icon="🌙"
        title={t.sleepTitle}
        value={sleepMinToday > 0 ? fmt(t.sleepSoFar, { dur: formatDuration(sleepMinToday, locale) }) : t.noneYet}
        sub={
          planSleepLine ??
          (prediction
            ? fmt(t.nextWindow, {
                a: formatTime(prediction.windowStart, locale),
                b: formatTime(prediction.windowEnd, locale),
              })
            : undefined)
        }
        href="/sleep"
        linkLabel={t.logSleep}
      />
    ),
    feeding: (
      <StatCard
        icon="🍼"
        title={t.feedingTitle}
        value={
          [
            breastOn && breastToday.count > 0
              ? fmt(t.breastfeedsToday, {
                  n: breastToday.count,
                  dur: formatNursingSeconds(breastToday.leftSec + breastToday.rightSec, locale),
                })
              : null,
            bottlesOn && bottles.length > 0
              ? fmt(t.bottlesToday, { n: bottles.length, total: bottleTotals })
              : null,
          ]
            .filter(Boolean)
            .join(" · ") || t.noneYet
        }
        sub={planFeedLine ?? undefined}
        href="/care"
        linkLabel={t.logFeed}
      />
    ),
    diapers: (
      <StatCard
        icon="💧"
        title={t.diapersTitle}
        value={diapers.length > 0 ? fmt(t.diapersCount, { n: diapers.length }) : t.noneYet}
        href="/care"
        linkLabel={t.logDiaper}
      />
    ),
    activities: (
      <StatCard
        icon="🎈"
        title={t.activitiesTitle}
        value={
          otherActivitiesToday.length > 0
            ? fmt(t.activitiesCount, { n: otherActivitiesToday.length })
            : t.noneYet
        }
        sub={
          otherActivitiesToday.length > 0
            ? [
                ...new Set(
                  otherActivitiesToday.map(
                    (a) => ACTIVITY_EMOJI[a.activity as ActivityId] ?? "⭐",
                  ),
                ),
              ].join(" ")
            : undefined
        }
        href="/activities"
        linkLabel={t.logActivity}
      />
    ),
    symptoms: (
      <StatCard
        icon="🤒"
        title={t.symptomsTitle}
        value={latestSymptom ? symptomText(latestSymptom) : t.symptomsNone}
        sub={
          symptomsToday > 0
            ? fmt(t.symptomsToday, { n: symptomsToday })
            : latestSymptom
              ? fmt(t.symptomsLastAt, {
                  when: `${new Date(latestSymptom.at).toLocaleDateString(dateLocale, { weekday: "short" })} ${formatTime(new Date(latestSymptom.at).getTime(), locale)}`,
                })
              : undefined
        }
        href="/care#symptoms"
        linkLabel={t.logSymptoms}
      />
    ),
  };

  const cardNames: Record<TodayWidgetId, { title: string; body: string; icon: string }> = {
    progress: { title: t.progressTitle, body: t.cardProgressBody, icon: "📊" },
    todo: { title: t.toDoTitle, body: t.cardTodoBody, icon: "✅" },
    solids: { title: t.solidsTitle, body: t.cardSolidsBody, icon: "🥄" },
    sleep: { title: t.sleepTitle, body: t.cardSleepBody, icon: "🌙" },
    feeding: {
      title: t.feedingTitle,
      body: breastOn && bottlesOn ? t.cardFeedingBody : bottlesOn ? t.cardBottlesBody : t.cardBreastBody,
      icon: "🍼",
    },
    diapers: { title: t.diapersTitle, body: t.cardDiapersBody, icon: "💧" },
    activities: { title: t.activitiesTitle, body: t.cardActivitiesBody, icon: "🎈" },
    symptoms: { title: t.symptomsTitle, body: t.cardSymptomsBody, icon: "🤒" },
  };

  const blocks = layoutBlocks(layout, available);
  const openEditor = () => {
    dismissNotice(LAYOUT_TIP_KEY);
    setEditing(true);
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold">{fmt(t.greeting, { name: baby.nickname })}</h1>
          <p className="text-sm text-muted-foreground">{dateLabel}</p>
        </div>
        <div className="flex gap-3 text-sm">
          <Link href="/history" className="text-primary underline underline-offset-2">
            {t.history}
          </Link>
          <Link href="/plan" className="text-primary underline underline-offset-2">
            {t.plan}
          </Link>
          {!editing && (
            <button
              type="button"
              onClick={openEditor}
              className="text-primary underline underline-offset-2"
            >
              {t.customize}
            </button>
          )}
        </div>
      </div>

      {!tipSeen && !editing && (
        <Card className="border-primary/40 bg-secondary/30">
          <CardContent className="space-y-3 p-4">
            <div className="space-y-1">
              <p className="text-sm font-semibold">{t.tipTitle}</p>
              <p className="text-sm text-muted-foreground">{t.tipBody}</p>
            </div>
            <div className="flex gap-2">
              <Button size="sm" onClick={openEditor}>
                {t.tipCustomize}
              </Button>
              <Button size="sm" variant="ghost" onClick={() => dismissNotice(LAYOUT_TIP_KEY)}>
                {t.tipDismiss}
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {editing ? (
        <TodayLayoutEditor
          layout={layout}
          available={available}
          names={cardNames}
          onChange={setTodayLayout}
          onReset={() => setTodayLayout(null)}
          onDone={() => setEditing(false)}
        />
      ) : blocks.length === 0 ? (
        <p className="rounded-xl border bg-card px-4 py-3 text-sm text-muted-foreground">
          {t.allHidden}{" "}
          <button type="button" onClick={openEditor} className="text-primary underline underline-offset-2">
            {t.allHiddenLink}
          </button>
        </p>
      ) : (
        blocks.map((block) =>
          block.kind === "card" ? (
            <div key={block.id}>{cards[block.id]}</div>
          ) : (
            // Done today — neighboring stat cards share one grid.
            <section key={block.ids.join("-")} className="space-y-2">
              {block.first && <h2 className="text-sm font-semibold">{t.doneTitle}</h2>}
              <div className="grid grid-cols-2 gap-2">
                {block.ids.map((id) => (
                  <div key={id} className="contents">
                    {cards[id]}
                  </div>
                ))}
              </div>
            </section>
          ),
        )
      )}
    </div>
  );
}
