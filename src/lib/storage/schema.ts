import { z } from "zod";
import { AGE_BANDS, ALLERGEN_IDS } from "@/content-schema/food";
import { AMOUNT_UNITS, SYMPTOM_IDS } from "./types";

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const isoDateTime = z.string().min(10);
/** Local wall-clock "HH:MM", 24-hour. */
const clockTime = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/);

/**
 * Intervention mode (2026-09-18). Bounded like every other family-entered
 * number: a bottle target over 500 ml or a 6-hour nap cap is a typo, and it
 * is better refused at the edge than instructed to a grandparent.
 */
export const interventionSchema = z.object({
  enabled: z.boolean(),
  goals: z
    .array(z.enum(["consolidate-feeds", "cap-day-sleep", "shift-bedtime", "night-wean", "self-settle"]))
    .max(5),
  startedOn: isoDate,
  step: z.number().int().min(1).max(20),
  flexMin: z.number().int().min(0).max(120),
  feedWindows: z
    .array(z.object({ at: clockTime, ml: z.number().positive().max(500), onWake: z.boolean().optional() }))
    .max(12),
  naps: z
    .array(
      z.object({
        from: clockTime.optional(),
        to: clockTime.optional(),
        capMin: z.number().int().min(10).max(240),
        hardStopAt: clockTime.optional(),
        startAt: clockTime.optional(),
      }),
    )
    .max(6),
  maxDaySleepMin: z.number().int().min(30).max(600).optional(),
  dayStartAt: clockTime.optional(),
  bedtimeAt: clockTime.optional(),
  nightCutoffAt: clockTime.optional(),
  nightFeedMl: z.number().positive().max(500).optional(),
});

export const babyProfileSchema = z.object({
  id: z.string().min(1),
  nickname: z.string().min(1),
  birthDate: isoDate,
  dueDate: isoDate.optional(),
  feedingStyle: z.enum(["purees", "baby-led", "mixed"]),
  allergyRisk: z.object({
    eczema: z.enum(["none", "mild-moderate", "severe"]),
    existingFoodAllergy: z.boolean(),
    familyHistoryAtopy: z.boolean(),
  }),
  knownAllergies: z.array(z.enum(ALLERGEN_IDS)),
  doctorAvoidList: z.array(z.string()),
  doctorClearances: z.array(z.enum(ALLERGEN_IDS)),
  conditions: z.array(z.enum(["reflux", "fpies-dx", "cmpa", "premature"])),
  startedSolidsOn: isoDate.optional(),
  textureStage: z.enum(["S1", "S2", "S3", "S4"]),
  allergenOrder: z.array(z.enum(ALLERGEN_IDS)).optional(),
  readiness: z.object({
    confirmedAt: isoDate.optional(),
    earlyStartApproved: z.boolean().optional(),
  }),
  disclaimerAcknowledgedAt: z.string().optional(),
  intervention: interventionSchema.optional(),
  clearedFoods: z.array(z.string().min(1).max(80)).max(500).optional(),
  // Open strings like activity ids: a module a later release adds survives.
  modulesOff: z.array(z.string().min(1).max(40)).max(50).optional(),
  updatedAt: isoDateTime.optional(),
});

export const exposureLogSchema = z.object({
  id: z.string().min(1),
  babyId: z.string().min(1),
  foodSlug: z.string().min(1),
  /** Display name for a `custom:` foodSlug (a user-added food). */
  customFoodName: z.string().min(1).max(60).optional(),
  date: isoDate,
  time: clockTime.optional(),
  mealSlot: z.enum(["breakfast", "lunch", "dinner", "snack"]).optional(),
  // Bounded so a slipped decimal or a hand-edited export can't render as a
  // nonsense serving; imports surface the row as skipped instead.
  quantity: z
    .object({ value: z.number().positive().max(10000), unit: z.enum(AMOUNT_UNITS) })
    .optional(),
  photoId: z.string().min(1).optional(),
  prepBandUsed: z.enum(AGE_BANDS),
  amountEaten: z.enum(["none", "taste", "some", "lots"]),
  enjoyment: z.enum(["loved", "neutral", "disliked", "refused"]),
  gagging: z.boolean(),
  symptoms: z.array(z.enum(SYMPTOM_IDS)),
  symptomOnset: z.enum(["immediate", "within-2h", "2-6h", "next-day"]).optional(),
  notes: z.string().optional(),
  updatedAt: isoDateTime.optional(),
});

export const allergenOverrideSchema = z.object({
  babyId: z.string().min(1).optional(),
  allergenId: z.enum(ALLERGEN_IDS),
  status: z.enum(["not-started", "introducing", "maintaining", "reacted-paused", "avoid-per-doctor"]),
  note: z.string().optional(),
  setOn: isoDate,
  updatedAt: isoDateTime.optional(),
});

export const checkInSchema = z.object({
  id: z.string().min(1),
  babyId: z.string().min(1),
  foodSlug: z.string().min(1),
  logId: z.string().min(1),
  createdAt: isoDateTime.optional(),
  dueAt: isoDateTime,
  status: z.enum(["pending", "done", "dismissed"]),
  updatedAt: isoDateTime.optional(),
});

export const planSchema = z.object({
  babyId: z.string().min(1),
  anchorMonday: isoDate,
  suggestedOn: isoDate.optional(),
  entries: z.array(
    z.object({
      id: z.string().min(1),
      foodSlug: z.string().min(1),
      weekIndex: z.number().int().min(0).max(51),
      dayIndex: z.number().int().min(0).max(364).optional(),
    }),
  ),
  updatedAt: isoDateTime.optional(),
});

export const sleepSessionSchema = z.object({
  id: z.string().min(1),
  babyId: z.string().min(1),
  start: isoDateTime,
  end: isoDateTime.optional(),
  inBedAt: isoDateTime.optional(),
  fellAsleepHow: z.enum(["fed", "rocked", "patted", "alone"]).optional(),
  whereSlept: z.enum(["crib", "arms", "stroller", "bed"]).optional(),
  plan: z.object({ startAt: isoDateTime, wakeBy: isoDateTime }).optional(),
  notes: z.string().max(500).optional(),
  updatedAt: isoDateTime.optional(),
});

/** The longest time one side of a breastfeed can record: four hours. */
export const NURSING_SIDE_MAX_SEC = 4 * 60 * 60;

/**
 * The body temperatures a symptom entry accepts, per unit. Wide enough for
 * any real reading, narrow enough that a slipped decimal (384) or the wrong
 * unit (38 °F) is refused instead of synced to the family.
 */
export const TEMPERATURE_RANGE = { C: { min: 34, max: 43 }, F: { min: 93, max: 110 } } as const;

export const careLogSchema = z.object({
  id: z.string().min(1),
  babyId: z.string().min(1),
  kind: z.enum(["formula", "diaper", "event", "breast", "symptom"]),
  at: isoDateTime,
  // Bounded like exposure quantities: a slipped decimal can't sync as a
  // 5-liter bottle.
  amount: z
    .object({ value: z.number().positive().max(2000), unit: z.enum(["ml", "oz"]) })
    .optional(),
  milk: z.enum(["formula", "breast_milk"]).optional(),
  // Four hours a side is far past any real feed, so a timer left running
  // overnight cannot sync as one.
  nursing: z
    .object({
      leftSec: z.number().int().min(0).max(NURSING_SIDE_MAX_SEC),
      rightSec: z.number().int().min(0).max(NURSING_SIDE_MAX_SEC),
      startSide: z.enum(["left", "right"]).optional(),
    })
    .refine((n) => n.leftSec + n.rightSec > 0, "A feed needs time on at least one side.")
    .optional(),
  diaper: z.enum(["wet", "dirty", "mixed", "dry"]).optional(),
  // Illness signs (2026-11-30). Any short string, not an enum, for the same
  // reason as activityLogSchema.activity: a newer client's signs must survive
  // a round trip through an older client or server.
  symptoms: z.array(z.string().min(1).max(40)).max(20).optional(),
  temperature: z
    .object({ value: z.number(), unit: z.enum(["C", "F"]) })
    .refine(
      (t) => t.value >= TEMPERATURE_RANGE[t.unit].min && t.value <= TEMPERATURE_RANGE[t.unit].max,
      "That temperature is outside the range a thermometer reads on a baby.",
    )
    .optional(),
  event: z.enum(["fussy", "nap_skipped", "night_resettled", "off_day"]).optional(),
  plan: z.object({ windowAt: isoDateTime, targetMl: z.number().positive().max(500) }).optional(),
  settleMinutes: z.number().int().min(0).max(600).optional(),
  // A free-text note on a bottle, change, or symptom entry: which formula,
  // spit-up, what the doctor said. Bounded so a pasted document cannot sync
  // as a log line.
  notes: z.string().max(500).optional(),
  updatedAt: isoDateTime.optional(),
});

export const activityLogSchema = z.object({
  id: z.string().min(1),
  babyId: z.string().min(1),
  // Any string, not an enum: a newer client's activity kinds must survive a
  // round-trip through an older client or server without being dropped.
  activity: z.string().min(1).max(40),
  date: isoDate,
  itemId: z.string().max(200).optional(),
  itemTitle: z.string().max(200).optional(),
  notes: z.string().max(2000).optional(),
  updatedAt: isoDateTime.optional(),
});

export const exportEnvelopeV1Schema = z.object({
  schemaVersion: z.literal(1),
  exportedAt: z.string(),
  baby: babyProfileSchema.nullable(),
  logs: z.array(z.unknown()),
  overrides: z.array(z.unknown()),
});

export const exportEnvelopeV2Schema = z.object({
  schemaVersion: z.literal(2),
  exportedAt: z.string(),
  babies: z.array(babyProfileSchema),
  activeBabyId: z.string().nullable(),
  logs: z.array(z.unknown()),
  overrides: z.array(z.unknown()),
  checkIns: z.array(z.unknown()),
  plans: z.array(z.unknown()),
  deletedLogIds: z.array(z.string()),
  // Added 2026-09-08 (sleep + care sync). Optional with defaults so exports
  // from older app versions still import, and the schemaVersion stays 2 so
  // older app versions can still read new exports (they drop the extras).
  sleepSessions: z.array(z.unknown()).default([]),
  careLogs: z.array(z.unknown()).default([]),
  deletedSleepIds: z.array(z.string()).default([]),
  deletedCareLogIds: z.array(z.string()).default([]),
  // Added 2026-09-10 (reading-habit sync).
  activityLogs: z.array(z.unknown()).default([]),
  deletedActivityIds: z.array(z.string()).default([]),
});
