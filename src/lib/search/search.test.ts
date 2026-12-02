import { describe, expect, it } from "vitest";
import { buildSearchIndex, featureEntries, searchEntries } from "./index";
import { enabledModules } from "@/lib/modules";
import { rankMatches, scoreMatch } from "./rank";
import { FOOD_CLASS_TERMS } from "../../../content/foods/search-classes";
import { allFoods } from "../../../content/foods";
import { FOOD_SEARCH_TERMS } from "../../../content/foods/search-terms";
import { ZH_FOODS } from "../../../content/i18n/zh/foods";
import { ZH_RECIPES } from "../../../content/i18n/zh/recipes";
import { ZH_GUIDES } from "../../../content/i18n/zh/guides";
import { ZH_ALLERGENS } from "../../../content/i18n/zh/allergens";

const zh = { foods: ZH_FOODS, recipes: ZH_RECIPES, guides: ZH_GUIDES, allergens: ZH_ALLERGENS };

describe("app-wide search", () => {
  const en = buildSearchIndex("en", null);
  const zhIndex = buildSearchIndex("zh", zh);

  it("finds a food by its English name, ranked first", () => {
    const hits = searchEntries(en, "banana");
    expect(hits[0].href).toBe("/foods/banana");
  });

  it("finds features through synonyms people actually type", () => {
    expect(searchEntries(en, "food menu")[0].href).toBe("/foods");
    expect(searchEntries(en, "diary")[0].href).toBe("/history");
    expect(searchEntries(en, "choking")[0].href).toBe("/safety");
    expect(searchEntries(en, "poem").some((h) => h.href === "/read")).toBe(true);
  });

  it("matches Chinese synonyms even in the English locale", () => {
    expect(searchEntries(en, "菜单")[0].href).toBe("/foods");
    expect(searchEntries(en, "古诗")[0].href).toBe("/read");
  });

  it("finds content by Chinese name once the overlays load", () => {
    const hits = searchEntries(zhIndex, "香蕉");
    expect(hits[0].href).toBe("/foods/banana");
    expect(hits[0].name).toBe(ZH_FOODS["banana"].name);
  });

  it("finds a food by any of its Chinese names even in the English locale", () => {
    // The RedNote feedback: 番茄/西红柿, 土豆/马铃薯, 红薯/山芋, 奇异果/猕猴桃.
    for (const [q, slug] of [
      ["番茄", "tomato"],
      ["西红柿", "tomato"],
      ["土豆", "potato"],
      ["马铃薯", "potato"],
      ["红薯", "sweet-potato"],
      ["山芋", "sweet-potato"],
      ["奇异果", "kiwi"],
      ["猕猴桃", "kiwi"],
      ["山药", "chinese-yam"],
      ["淮山", "chinese-yam"],
    ] as const) {
      expect(searchEntries(en, q)[0]?.href, q).toBe(`/foods/${slug}`);
    }
  });

  it("an exact feature name beats content whose name merely starts with it", () => {
    // "plan" must rank the Plan page above plantain.
    expect(searchEntries(en, "plan")[0].href).toBe("/plan");
  });

  it("returns nothing for a blank query and caps the result count", () => {
    expect(searchEntries(en, "  ")).toHaveLength(0);
    expect(searchEntries(en, "a", 10).length).toBeLessThanOrEqual(10);
  });

  it("every feature href is unique and starts with a slash", () => {
    const features = featureEntries("en");
    const hrefs = features.map((f) => f.href);
    expect(new Set(hrefs).size).toBe(hrefs.length);
    for (const h of hrefs) expect(h.startsWith("/")).toBe(true);
  });
});

describe("search leaves out the modules a family turned off (design/modules.md)", () => {
  const hrefs = (entries: { href: string }[]) => entries.map((e) => e.href);

  it("offers every tracker by default", () => {
    const all = hrefs(featureEntries("en"));
    for (const h of ["/care", "/care#symptoms", "/sleep", "/activities"]) expect(all).toContain(h);
    expect(hrefs(featureEntries("en", enabledModules(null)))).toEqual(all);
  });

  it("drops a destination whose only module is off", () => {
    const on = enabledModules({ modulesOff: ["sleep", "activities", "symptoms"] });
    const quick = hrefs(featureEntries("en", on));
    expect(quick).not.toContain("/sleep");
    expect(quick).not.toContain("/activities");
    expect(quick).not.toContain("/care#symptoms");
    expect(quick).toContain("/care");
    const index = buildSearchIndex("en", null, on);
    expect(hrefs(searchEntries(index, "nap"))).not.toContain("/sleep");
    expect(hrefs(searchEntries(index, "fever"))).not.toContain("/care#symptoms");
  });

  it("stops matching breastfeeding words once breastfeeding is off, and keeps diaper words", () => {
    const on = enabledModules({ modulesOff: ["breastfeeding"] });
    const index = buildSearchIndex("en", null, on);
    expect(hrefs(searchEntries(index, "nursing"))).not.toContain("/care");
    expect(hrefs(searchEntries(index, "diaper"))).toContain("/care");
    expect(hrefs(searchEntries(index, "formula"))).toContain("/care");
    // Breast milk still goes in a bottle.
    expect(hrefs(searchEntries(index, "breast milk"))).toContain("/care");
    expect(hrefs(searchEntries(buildSearchIndex("en", null), "nursing"))).toContain("/care");
  });

  it("drops /care once its feeding and diaper modules are all off", () => {
    const on = enabledModules({ modulesOff: ["breastfeeding", "bottles", "diapers"] });
    expect(hrefs(featureEntries("en", on))).not.toContain("/care");
    expect(hrefs(featureEntries("en", on))).toContain("/care#symptoms");
  });
});

describe("food picker ranking (src/lib/search/rank.ts)", () => {
  /** What the /log form and the /foods browser feed rankMatches. */
  const pickerTerms = (f: { name: string; slug: string; aliases: string[] }) => ({
    name: f.name,
    alt: [...(FOOD_SEARCH_TERMS[f.slug] ?? f.aliases), f.slug],
    cls: FOOD_CLASS_TERMS[f.slug],
  });

  it('puts every pea in the first eight results for "pea"', () => {
    // The bug this ranking exists for: 11 foods match "pea", and the
    // unranked first eight were barley, chickpeas, couscous, hummus, mint,
    // peach, peanut butter, and pear. Peas ranked ninth and never rendered,
    // so a parent feeding peas was told the app had no such food.
    const hits = rankMatches(allFoods, "pea", pickerTerms, 8).map((f) => f.slug);
    for (const slug of ["peas", "snap-peas", "split-peas"]) {
      expect(hits, slug).toContain(slug);
    }
    // Foods actually named Pea* lead; "pear" ties with "peas" on the prefix
    // rule and on name length, so assert the cluster, not one winner.
    expect(hits.slice(0, 5).sort()).toEqual(["pea-shoots", "peach", "peanut-butter", "pear", "peas"]);
  });

  it("ranks a name hit above a hit on someone else's alias", () => {
    const hits = rankMatches(allFoods, "pea", pickerTerms);
    const rank = (slug: string) => hits.findIndex((f) => f.slug === slug);
    for (const alias of ["barley", "couscous", "hummus", "mint"]) {
      expect(rank("peas"), alias).toBeLessThan(rank(alias));
    }
  });

  it("finds a food by its Chinese name through the picker terms", () => {
    for (const [q, slug] of [
      ["豌豆", "peas"],
      ["西红柿", "tomato"],
      ["牛油果", "avocado"],
    ] as const) {
      expect(rankMatches(allFoods, q, pickerTerms, 8)[0]?.slug, q).toBe(slug);
    }
  });

  it("shows the other livers when a parent searches one of them", () => {
    // 猪肝 and 鸡肝 share no substring, so the term index alone shows one
    // liver and hides the other — the choice a parent is actually making.
    const forPorkLiver = rankMatches(allFoods, "猪肝", pickerTerms, 8).map((f) => f.slug);
    expect(forPorkLiver[0]).toBe("pork-liver");
    expect(forPorkLiver).toContain("liver");

    const forChickenLiver = rankMatches(allFoods, "鸡肝", pickerTerms, 8).map((f) => f.slug);
    expect(forChickenLiver[0]).toBe("liver");
    expect(forChickenLiver).toContain("pork-liver");

    const forLiver = rankMatches(allFoods, "liver", pickerTerms, 8).map((f) => f.slug);
    expect(forLiver).toEqual(expect.arrayContaining(["liver", "pork-liver"]));
  });

  it("keeps a class hit below every direct hit", () => {
    // "Chicken liver" names one food; pork liver only answers the class.
    const hits = rankMatches(allFoods, "chicken liver", pickerTerms, 8).map((f) => f.slug);
    expect(hits[0]).toBe("liver");
    expect(hits).toContain("pork-liver");
    expect(scoreMatch("Pork liver", ["猪肝"], "鸡肝", ["liver", "肝"])).toBeLessThan(
      scoreMatch("Chicken liver", ["鸡肝"], "鸡肝", ["liver", "肝"]),
    );
  });

  it("a class term reaches nothing on its own when the query names no class", () => {
    expect(scoreMatch("Pork liver", ["猪肝"], "tomato", ["liver", "肝"])).toBe(0);
  });

  it("scores an exact name above a prefix above a substring above an alias", () => {
    expect(scoreMatch("Peas", [], "peas")).toBeGreaterThan(scoreMatch("Peas", [], "pea"));
    expect(scoreMatch("Peas", [], "pea")).toBeGreaterThan(scoreMatch("Snap peas", [], "pea"));
    expect(scoreMatch("Snap peas", [], "pea")).toBeGreaterThan(scoreMatch("Barley", ["pearl barley"], "pea"));
    expect(scoreMatch("Barley", ["barley"], "zzz")).toBe(0);
  });

  it("returns nothing for a blank query and truncates only after ranking", () => {
    expect(rankMatches(allFoods, "   ", pickerTerms)).toHaveLength(0);
    expect(rankMatches(allFoods, "pea", pickerTerms, 3)).toHaveLength(3);
  });

  // The food requests parents actually sent, each a dish made of catalog
  // foods. Every component must surface so the parent can tap them one by one
  // instead of adding the dish as a custom food.
  it("surfaces every catalog food named inside a dish query", () => {
    const cases: [string, string[]][] = [
      ["鸡蛋红薯", ["egg", "sweet-potato"]],
      ["Pork with green beans and sweet potatoes", ["pork", "green-beans", "sweet-potato"]],
      ["Banana Porridge", ["banana", "oatmeal"]],
      ["baby porridge", ["rice", "oatmeal"]],
      ["Egg white", ["egg"]],
    ];
    for (const [q, slugs] of cases) {
      const hits = rankMatches(allFoods, q, pickerTerms, 8).map((f) => f.slug);
      for (const slug of slugs) expect(hits, `${q} → ${slug}`).toContain(slug);
    }
  });

  it("a component hit sits below every direct hit and needs a whole word in Latin script", () => {
    expect(scoreMatch("Egg", [], "egg white")).toBeLessThan(scoreMatch("Barley", ["pearl barley"], "pea"));
    expect(scoreMatch("Egg", [], "egg white")).toBeGreaterThan(scoreMatch("Pork liver", [], "猪肝", ["肝"]));
    expect(scoreMatch("Peas", [], "peanut stew")).toBe(0);
    expect(scoreMatch("Pea", [], "peanut stew")).toBe(0);
    expect(scoreMatch("Peas", [], "peas and carrots")).toBe(25);
    expect(scoreMatch("Sweet potato", [], "pork with sweet potatoes")).toBe(25);
    // One CJK character is too little to name a food inside a query.
    expect(scoreMatch("Rice", ["粥"], "小米粥")).toBe(0);
  });
});
