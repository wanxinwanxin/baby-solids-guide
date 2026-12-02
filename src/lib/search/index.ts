import { allFoods } from "../../../content/foods";
import { FOOD_SEARCH_TERMS } from "../../../content/foods/search-terms";
import { FOOD_CLASS_TERMS } from "../../../content/foods/search-classes";
import { allRecipes } from "../../../content/recipes";
import { allGuides } from "../../../content/guides";
import { allergenPrograms } from "../../../content/allergens";
import type { AllergenL10n, FoodL10n, GuideL10n, RecipeL10n } from "@/content-schema/l10n";
import type { Locale } from "@/lib/i18n/config";
import { anyOn, MODULE_IDS, type ModuleId } from "@/lib/modules";
import { rankMatches } from "./rank";

/**
 * App-wide search: one flat index over destinations ("features") and the
 * content corpus. This module pulls the whole bundled corpus in, so it is
 * only ever imported from the lazily-loaded SearchDialog chunk — never from
 * the nav itself.
 */

export type SearchGroup = "feature" | "food" | "recipe" | "guide" | "allergen";

export type SearchEntry = {
  href: string;
  /** Display name in the active locale. */
  name: string;
  /** Secondary match strings: the other locale's name, aliases, synonyms. */
  alt: string[];
  group: SearchGroup;
  /** Class terms: a query that contains one also reaches this entry. */
  cls?: string[];
  emoji?: string;
};

/** Optional zh overlays (loaded lazily, mirroring content-client.ts). */
export type ZhOverlays = {
  foods: Record<string, FoodL10n>;
  recipes: Record<string, RecipeL10n>;
  guides: Record<string, GuideL10n>;
  allergens: Record<string, AllergenL10n>;
};

/**
 * A destination. `modules` names the trackers it belongs to: it is found
 * while one of them is on (design/modules.md). `moduleKeywords` are words
 * that reach it only while that module is on, so "breastfeed" stops finding
 * /care once breastfeeding is off while "diaper" still does.
 */
type Feature = {
  href: string;
  en: string;
  zh: string;
  keywords: string[];
  modules?: readonly ModuleId[];
  moduleKeywords?: Partial<Record<ModuleId, string[]>>;
};

const ALL_MODULES: ReadonlySet<ModuleId> = new Set(MODULE_IDS);

/**
 * Hand-curated destinations with the words people actually reach for —
 * including the ones our labels do not use ("food menu", "菜单", "diary").
 * Keep keywords lowercase.
 */
const FEATURES: Feature[] = [
  {
    href: "/today",
    en: "Today",
    zh: "今日",
    keywords: ["what to feed", "picks", "daily", "home", "今天吃什么", "推荐", "首页"],
  },
  {
    href: "/log",
    en: "Log a food",
    zh: "记录喂食",
    keywords: ["log", "record", "add entry", "记一笔", "添加记录", "记录"],
  },
  {
    href: "/history",
    en: "Feeding history",
    zh: "喂养历史",
    keywords: ["journal", "diary", "past meals", "photos", "日记", "历史", "照片"],
  },
  {
    href: "/foods",
    en: "Food library",
    zh: "食物库",
    keywords: [
      "food menu", "food list", "all foods", "database", "how to cut", "texture",
      "菜单", "食物列表", "怎么切", "质地", "辅食",
    ],
  },
  {
    href: "/recipes",
    en: "Recipes",
    zh: "食谱",
    keywords: ["meal ideas", "cook", "combos", "菜谱", "做饭", "做法"],
  },
  {
    href: "/plan",
    en: "Plan",
    zh: "计划",
    keywords: ["planner", "schedule", "week", "print", "日程", "排期", "打印"],
  },
  {
    href: "/learn",
    en: "Learn",
    zh: "学习",
    keywords: ["guides", "articles", "basics", "when to start", "指南", "入门", "什么时候开始"],
  },
  {
    href: "/allergens",
    en: "Allergen tracker",
    zh: "过敏原追踪",
    keywords: ["allergy", "peanut", "egg", "exposure", "过敏", "花生", "鸡蛋"],
  },
  {
    href: "/insights",
    en: "Insights",
    zh: "洞察",
    keywords: ["stats", "charts", "progress", "variety", "统计", "图表", "进度"],
  },
  {
    href: "/activities",
    en: "Activities",
    zh: "亲子活动",
    modules: ["activities"],
    keywords: [
      "sing", "singing", "exercise", "tummy time", "outdoors", "play",
      "movement", "crawling", "rolling", "cruising", "milestones", "what to do with baby",
      "fine motor", "sensory play", "object permanence", "pincer grasp", "baby games", "peekaboo",
      "早教", "唱歌", "运动", "户外", "活动", "趴卧", "大运动", "爬", "翻身", "和宝宝玩什么",
      "精细动作", "感官", "认知", "语言", "社交", "亲子游戏", "早教游戏",
    ],
  },
  {
    href: "/gallery",
    en: "Food gallery",
    zh: "食物图鉴",
    keywords: ["unlock", "collection", "badges", "achievements", "图鉴", "解锁", "成就", "徽章", "排敏"],
  },
  {
    href: "/safety",
    en: "Safety & emergency",
    zh: "安全与紧急",
    keywords: ["choking", "gagging", "cpr", "911", "first aid", "窒息", "干呕", "急救", "紧急"],
  },
  {
    href: "/care",
    en: "Feeding & diapers",
    zh: "喂奶与尿布",
    modules: ["breastfeeding", "bottles", "diapers"],
    keywords: [],
    moduleKeywords: {
      breastfeeding: [
        "feed", "milk", "breastfeed", "breastfeeding", "nursing", "nurse", "breast milk",
        "left side", "right side",
        "喂奶", "亲喂", "母乳", "哺乳", "喂母乳", "左侧", "右侧",
      ],
      bottles: ["formula", "bottle", "feed", "milk", "breast milk", "配方奶", "奶瓶", "喂奶", "奶量", "母乳"],
      diapers: ["diaper", "poop", "pee", "nappy", "change", "尿布", "换尿布", "大便", "小便", "拉屎"],
    },
  },
  {
    href: "/care#symptoms",
    en: "Symptoms",
    zh: "症状",
    modules: ["symptoms"],
    keywords: [
      "symptom", "sick", "illness", "ill", "unwell", "fever", "temperature", "cough", "cold",
      "runny nose", "congestion", "vomit", "thermometer", "medicine",
      "生病", "不舒服", "发烧", "发热", "体温", "咳嗽", "感冒", "流鼻涕", "鼻塞", "吃药",
    ],
  },
  {
    href: "/sleep",
    en: "Sleep windows",
    zh: "睡眠时段",
    modules: ["sleep"],
    keywords: [
      "sleep", "nap", "naps", "bedtime", "wake window", "tired", "drowsy",
      "睡眠", "小睡", "午睡", "就寝", "哄睡", "清醒时长", "犯困",
    ],
  },
  {
    href: "/read",
    en: "Read to baby",
    zh: "读给宝宝",
    keywords: [
      "rhymes", "poems", "poetry", "nursery", "read aloud", "pinyin",
      "唐诗", "古诗", "童谣", "拼音", "念", "朗读",
    ],
  },
  {
    href: "/account",
    en: "Account & sync",
    zh: "账户与同步",
    keywords: [
      "sign in", "login", "family", "invite", "partner", "backup", "caregiver", "export",
      "登录", "家人", "邀请", "同步", "备份", "看护", "导出",
    ],
  },
  {
    href: "/about",
    en: "About & sources",
    zh: "关于与来源",
    keywords: ["methodology", "sources", "privacy", "contact", "来源", "方法", "隐私", "联系"],
  },
  {
    href: "/onboarding",
    en: "Set up a baby",
    zh: "设置宝宝",
    keywords: ["add baby", "get started", "new baby", "profile", "添加宝宝", "开始", "档案"],
  },
];

/**
 * Destination entries alone — the dialog shows these before any query.
 * `enabled` is the set of modules that are on (design/modules.md); a
 * destination of a module that is off is left out. Omitted, everything is on.
 */
export function featureEntries(
  locale: Locale,
  enabled: ReadonlySet<ModuleId> = ALL_MODULES,
): SearchEntry[] {
  return FEATURES.filter((f) => anyOn(enabled, f.modules ?? [])).map((f) => {
    const moduleWords = Object.entries(f.moduleKeywords ?? {}).flatMap(([id, words]) =>
      enabled.has(id as ModuleId) ? (words ?? []) : [],
    );
    return {
      href: f.href,
      name: locale === "zh" ? f.zh : f.en,
      alt: [...new Set([locale === "zh" ? f.en : f.zh, ...f.keywords, ...moduleWords])],
      group: "feature" as const,
    };
  });
}

/**
 * The full index. `zh` carries the lazily-loaded overlays so Chinese names
 * are searchable in the zh locale; pass null before they arrive (or in en)
 * and the English corpus is used alone. `enabled` as in featureEntries.
 */
export function buildSearchIndex(
  locale: Locale,
  zh: ZhOverlays | null,
  enabled: ReadonlySet<ModuleId> = ALL_MODULES,
): SearchEntry[] {
  const entries: SearchEntry[] = featureEntries(locale, enabled);
  for (const f of allFoods) {
    const overlay = zh?.foods[f.slug];
    const name = (locale === "zh" && overlay?.name) || f.name;
    // Every common name in both languages is always searchable, whatever the
    // UI locale — a Chinese user on the English UI still finds 番茄 / 土豆.
    const alt = [...(FOOD_SEARCH_TERMS[f.slug] ?? f.aliases)];
    if (name !== f.name) alt.push(f.name);
    entries.push({
      href: `/foods/${f.slug}`,
      name,
      alt,
      group: "food",
      cls: FOOD_CLASS_TERMS[f.slug],
      emoji: f.emoji,
    });
  }
  for (const r of allRecipes) {
    const overlay = zh?.recipes[r.slug];
    const name = (locale === "zh" && overlay?.name) || r.name;
    const alt = overlay ? [overlay.name, r.name] : [];
    entries.push({ href: `/recipes/${r.slug}`, name, alt, group: "recipe" });
  }
  for (const g of allGuides) {
    const overlay = zh?.guides[g.slug];
    const name = (locale === "zh" && overlay?.title) || g.title;
    const alt = overlay ? [overlay.title, g.title] : [];
    entries.push({ href: `/learn/${g.slug}`, name, alt, group: "guide" });
  }
  for (const a of allergenPrograms) {
    const overlay = zh?.allergens[a.id];
    const name = (locale === "zh" && overlay?.name) || a.name;
    const alt = overlay ? [overlay.name, a.name] : [];
    entries.push({ href: `/allergens/${a.id}`, name, alt, group: "allergen" });
  }
  return entries;
}

/** Rank matches; ties break toward shorter names (the more exact hit). */
export function searchEntries(entries: SearchEntry[], query: string, limit = 14): SearchEntry[] {
  return rankMatches(entries, query, (e) => ({ name: e.name, alt: e.alt, cls: e.cls }), limit);
}
