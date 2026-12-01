import { describe, expect, it } from "vitest";
import {
  anyOn,
  CARE_MODULES,
  enabledModules,
  lockedModules,
  MODULE_IDS,
  normalizeModulesOff,
  widgetOn,
  WIDGET_MODULES,
  withModule,
} from "./modules";
import { TODAY_WIDGET_IDS } from "./today-layout";

const all = new Set(MODULE_IDS);

describe("normalizeModulesOff", () => {
  it("reads a missing or broken value as nothing off", () => {
    expect(normalizeModulesOff(undefined)).toEqual([]);
    expect(normalizeModulesOff(null)).toEqual([]);
    expect(normalizeModulesOff("sleep")).toEqual([]);
    expect(normalizeModulesOff({ sleep: true })).toEqual([]);
    expect(normalizeModulesOff([])).toEqual([]);
  });

  it("drops unknown ids, non-strings and repeats, in the default order", () => {
    expect(normalizeModulesOff(["sleep", "pumping", 3, null, "breastfeeding", "sleep", "Solids"])).toEqual([
      "breastfeeding",
      "sleep",
    ]);
  });
});

describe("enabledModules", () => {
  it("turns every module on by default, so nothing changes for existing families", () => {
    expect(enabledModules(null)).toEqual(all);
    expect(enabledModules(undefined)).toEqual(all);
    expect(enabledModules({})).toEqual(all);
    expect(enabledModules({ modulesOff: [] })).toEqual(all);
  });

  it("leaves out the modules the family turned off", () => {
    const on = enabledModules({ modulesOff: ["breastfeeding", "symptoms"] });
    expect([...on]).toEqual(["bottles", "diapers", "sleep", "activities"]);
  });

  it("keeps a module on when the saved list only has an id it does not know", () => {
    // A later release's module ("pumping") is off there; here everything is on.
    expect(enabledModules({ modulesOff: ["pumping"] })).toEqual(all);
  });

  it("keeps bottles and sleep on while the feeding and sleep plan is on", () => {
    const profile = { modulesOff: ["bottles", "sleep", "diapers"], intervention: { enabled: true } };
    expect(lockedModules(profile)).toEqual(["bottles", "sleep"]);
    const on = enabledModules(profile);
    expect(on.has("bottles")).toBe(true);
    expect(on.has("sleep")).toBe(true);
    expect(on.has("diapers")).toBe(false);
  });

  it("brings the family's choice back when the plan ends", () => {
    const profile = { modulesOff: ["bottles"], intervention: { enabled: false } };
    expect(lockedModules(profile)).toEqual([]);
    expect(enabledModules(profile).has("bottles")).toBe(false);
  });
});

describe("withModule", () => {
  it("adds an id to turn a module off and removes it to turn it on", () => {
    const off = withModule(undefined, "breastfeeding", false);
    expect(off).toEqual(["breastfeeding"]);
    expect(withModule(off, "breastfeeding", true)).toEqual([]);
  });

  it("is idempotent", () => {
    expect(withModule(["sleep"], "sleep", false)).toEqual(["sleep"]);
    expect(withModule([], "sleep", true)).toEqual([]);
  });

  it("keeps ids it does not know, so a newer app version's choice survives", () => {
    expect(withModule(["pumping", "sleep"], "diapers", false)).toEqual(["pumping", "sleep", "diapers"]);
    expect(withModule(["pumping", "sleep"], "sleep", true)).toEqual(["pumping"]);
  });

  it("cleans junk out of a broken saved value", () => {
    expect(withModule("sleep", "diapers", false)).toEqual(["diapers"]);
    expect(withModule([3, "", "x".repeat(41), "sleep", "sleep"], "diapers", false)).toEqual([
      "sleep",
      "diapers",
    ]);
  });

  it("round-trips through normalizeModulesOff", () => {
    let saved: string[] = [];
    for (const id of MODULE_IDS) saved = withModule(saved, id, false);
    expect(normalizeModulesOff(saved)).toEqual([...MODULE_IDS]);
    expect(enabledModules({ modulesOff: saved }).size).toBe(0);
  });
});

describe("where each module shows", () => {
  it("shows /care while any of its four modules is on", () => {
    expect(anyOn(all, CARE_MODULES)).toBe(true);
    expect(anyOn(enabledModules({ modulesOff: ["breastfeeding", "bottles", "diapers"] }), CARE_MODULES)).toBe(true);
    expect(anyOn(enabledModules({ modulesOff: [...CARE_MODULES] }), CARE_MODULES)).toBe(false);
  });

  it("always shows solids (an empty module list)", () => {
    expect(anyOn(new Set(), [])).toBe(true);
  });

  it("maps only real cards to real modules", () => {
    for (const [card, mods] of Object.entries(WIDGET_MODULES)) {
      expect(TODAY_WIDGET_IDS).toContain(card);
      for (const m of mods ?? []) expect(MODULE_IDS).toContain(m);
    }
  });

  it("keeps the solids cards whatever is off", () => {
    const none = enabledModules({ modulesOff: [...MODULE_IDS] });
    expect(TODAY_WIDGET_IDS.filter((id) => widgetOn(none, id))).toEqual(["todo", "solids"]);
    expect(TODAY_WIDGET_IDS.filter((id) => widgetOn(all, id))).toEqual([...TODAY_WIDGET_IDS]);
  });

  it("shows the Feeding card while breastfeeding or bottles is on", () => {
    expect(widgetOn(enabledModules({ modulesOff: ["breastfeeding"] }), "feeding")).toBe(true);
    expect(widgetOn(enabledModules({ modulesOff: ["bottles"] }), "feeding")).toBe(true);
    expect(widgetOn(enabledModules({ modulesOff: ["breastfeeding", "bottles"] }), "feeding")).toBe(false);
  });

  it("hides Today's progress with activities, since five of its six segments are activities", () => {
    expect(widgetOn(enabledModules({ modulesOff: ["activities"] }), "progress")).toBe(false);
  });
});
