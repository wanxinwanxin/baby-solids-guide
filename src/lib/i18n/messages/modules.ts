import type { Msg, Msgs } from "../config";
import type { ModuleId } from "@/lib/modules";

/**
 * "What you track" (design/modules.md): the trackers a family can turn
 * off, the settings section on /more, and the note a page shows when its
 * module is off.
 */

/** Each module's name and its one-line description in the settings list. */
export const MODULE_MSGS: Record<ModuleId, { name: Msg; desc: Msg; icon: string }> = {
  breastfeeding: {
    name: { en: "Breastfeeding", zh: "亲喂" },
    desc: { en: "Time nursing sessions, side by side", zh: "记录亲喂时长，左右两侧分开计" },
    icon: "🤱",
  },
  bottles: {
    name: { en: "Bottles", zh: "奶瓶" },
    desc: { en: "Formula and breast-milk bottles, with amounts", zh: "配方奶和母乳瓶喂，记录奶量" },
    icon: "🍼",
  },
  diapers: {
    name: { en: "Diapers", zh: "尿布" },
    desc: { en: "Wet and dirty diapers", zh: "记录尿湿和便便" },
    icon: "💧",
  },
  sleep: {
    name: { en: "Sleep", zh: "睡眠" },
    desc: { en: "Naps, nights, and the next sleep window", zh: "小睡、夜觉和下一个入睡窗口" },
    icon: "🌙",
  },
  activities: {
    name: { en: "Activities", zh: "亲子活动" },
    desc: { en: "Reading, singing, tummy time, and other play", zh: "读书、唱歌、趴卧等亲子活动" },
    icon: "🎈",
  },
  symptoms: {
    name: { en: "Symptoms", zh: "症状" },
    desc: { en: "What you notice while baby is unwell", zh: "宝宝不舒服时观察到的症状" },
    icon: "🤒",
  },
};

export const modulesMsgs = {
  /** The section heading on /more, the More-menu link, and the Today editor hint link. */
  title: { en: "What you track", zh: "记录哪些内容" },
  intro: {
    en: "Turn off what your family doesn't use. It disappears from the whole app, and nothing you logged is deleted: turn it back on and everything comes back.",
    zh: "关掉家里用不上的功能，它会从整个应用中消失。已记录的内容不会删除：重新打开后，一切都会回来。",
  },
  solidsNote: {
    en: "Solids (foods, the log, the plan, recipes, and allergens) always stays on.",
    zh: "辅食（食物、记录、计划、食谱和过敏原）始终开启。",
  },
  /** {name} = the baby's nickname. */
  scope: {
    en: "For {name}, on every phone in your family.",
    zh: "适用于{name}，家里每台手机同步生效。",
  },
  scopeManyBabies: {
    en: "For {name}, on every phone in your family. Each baby has its own list: switch babies at the top to change another.",
    zh: "适用于{name}，家里每台手机同步生效。每个宝宝单独设置：在顶部切换宝宝即可修改另一个。",
  },
  noBaby: {
    en: "Set up a baby first, then choose what you track.",
    zh: "请先添加宝宝，再选择要记录的内容。",
  },
  noBabyLink: { en: "Set up a baby", zh: "添加宝宝" },
  /** Switch label; {module} = the module name. */
  switchAria: { en: "Track {module}", zh: "记录{module}" },
  lockedNote: {
    en: "Stays on while the feeding and sleep plan is on. Turn the plan off below first.",
    zh: "喂养和睡眠计划开启期间保持打开。请先在下方关闭计划。",
  },

  /** The note on a page whose module is off. {modules} = the module names. */
  offTitle: { en: "Turned off: {modules}", zh: "已关闭：{modules}" },
  offBody: {
    en: "Your family turned this off in What you track. Nothing you logged was deleted.",
    zh: "你们在“记录哪些内容”中关闭了它。已记录的内容没有删除。",
  },
  /** {module} = the module name. */
  turnOn: { en: "Turn {module} back on", zh: "重新打开{module}" },
  changeLink: { en: "Change what you track", zh: "修改记录内容" },

  /** The hint under the Full day Today editor. */
  editorHint: {
    en: "A module your family turned off has no card here.",
    zh: "关闭的功能不会在这里显示卡片。",
  },
} satisfies Msgs;
