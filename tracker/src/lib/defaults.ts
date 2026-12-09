import { addDays, toKey, type DateKey } from "./dates";

export const PLAN_DAYS = 90;

/**
 * Live plan window. The store calls setPlanStart() on every render with the saved start date,
 * or with today while the plan hasn't started (so an unstarted plan always reads Day 1).
 * ES module live bindings mean every importer sees the current values.
 */
export let PLAN_START: DateKey = toKey(new Date());
export let PLAN_END: DateKey = addDays(PLAN_START, PLAN_DAYS - 1);
export function setPlanStart(k: DateKey) {
  if (k === PLAN_START) return;
  PLAN_START = k;
  PLAN_END = addDays(k, PLAN_DAYS - 1);
}

export const MONTHS = [
  { n: 1, from: 1, to: 30, theme: "Build the foundation" },
  { n: 2, from: 31, to: 60, theme: "Portfolio & first client" },
  { n: 3, from: 61, to: 90, theme: "Make money" },
] as const;

export type AreaId = "din" | "body" | "english" | "money" | "skill" | "discipline";

export const AREAS: Record<AreaId, { name: string; color: string }> = {
  din: { name: "Din", color: "#34d399" },
  body: { name: "Body", color: "#f97316" },
  english: { name: "English", color: "#60a5fa" },
  money: { name: "Money", color: "#facc15" },
  skill: { name: "Skill", color: "#a78bfa" },
  discipline: { name: "Discipline", color: "#f472b6" },
};
export const AREA_IDS = Object.keys(AREAS) as AreaId[];

export interface Habit {
  id: string;
  name: string;
  area: AreaId;
  /** Scheduled weekdays, 0 = Sunday … 6 = Saturday */
  days: number[];
  /** Icon key from lib/icons.tsx; optional so habits saved by older versions still load. */
  icon?: string;
  /** Free-text target such as "15 min" or "5 h". */
  target?: string;
}

export interface Goal {
  id: string;
  /** Legacy grouping; kept for compatibility. `category` is what the UI shows. */
  area: AreaId;
  name: string;
  start: number;
  current: number;
  target: number;
  unit: string;
  /** Built-in category name, a user-created one, or "None". Missing on older data. */
  category?: string;
}

export type Priority = "low" | "medium" | "high";

export interface Todo {
  id: string;
  title: string;
  /** Due date, or null for "no date". */
  date: DateKey | null;
  priority: Priority;
  done: boolean;
  /** Epoch ms, used for stable ordering. */
  createdAt: number;
}

export interface Milestone {
  id: string;
  month: 1 | 2 | 3;
  text: string;
  done: boolean;
}

export interface WeeklyReview {
  outreach: number;
  deepWorkHours: number;
  wentWell: string;
  didntWork: string;
  nextFocus: string;
  /** Added later; optional so reviews saved by older versions still load. */
  notes?: string;
  plan?: string;
}

export interface BodyLog {
  id: string;
  date: DateKey;
  weight: number | null;
  pullups: number | null;
  dips: number | null;
  pushups: number | null;
}

export const DATA_VERSION = 1;

export interface AppData {
  version: typeof DATA_VERSION;
  habits: Habit[];
  goals: Goal[];
  milestones: Milestone[];
  /** date → ids of habits completed that day */
  checks: Record<DateKey, string[]>;
  /** Monday date → review */
  reviews: Record<DateKey, WeeklyReview>;
  bodyLogs: BodyLog[];
  /**
   * Day 1 of the plan, or null until the user presses Start or checks in for the first time.
   * Optional so older saves load; normalizeData() fills it in.
   */
  startDate?: DateKey | null;
  /** To-do list; separate from habits and never counted in completion. */
  todos?: Todo[];
  /** User-created goal categories. */
  categories?: string[];
}

export const EVERY_DAY = [0, 1, 2, 3, 4, 5, 6];
const MON_SAT = [1, 2, 3, 4, 5, 6];

/** Stable ids used by the dashboard and weekly review stats. */
export const HABIT = {
  fajr: "fajr",
  prayers: "prayers",
  workout: "workout",
  deepWork: "deepwork",
  clean: "clean",
} as const;

export const BODY_GOAL = {
  pullups: "pullups",
  dips: "dips",
  pushups: "pushups",
  weight: "weight",
} as const;

export function defaultData(): AppData {
  const habits: Habit[] = [
    { id: HABIT.fajr, name: "Fajr in jama'a", area: "din", days: EVERY_DAY, icon: "sunrise" },
    { id: HABIT.prayers, name: "5 prayers on time", area: "din", days: EVERY_DAY, icon: "moon" },
    { id: "quran", name: "Quran (15 min)", area: "din", days: EVERY_DAY, icon: "book", target: "15 min" },
    { id: HABIT.workout, name: "Calisthenics workout", area: "body", days: MON_SAT, icon: "dumbbell" },
    { id: "cold", name: "Cold shower", area: "discipline", days: EVERY_DAY, icon: "snowflake" },
    { id: HABIT.deepWork, name: "Deep work (5h)", area: "skill", days: MON_SAT, icon: "brain", target: "5 h" },
    { id: "english", name: "English (60 min)", area: "english", days: EVERY_DAY, icon: "languages", target: "60 min" },
    { id: HABIT.clean, name: "Clean: no porn / scroll / cigarette", area: "discipline", days: EVERY_DAY, icon: "shield" },
  ];
  const g = (id: string, area: AreaId, category: string, name: string, start: number, target: number, unit: string): Goal => ({
    id,
    area,
    category,
    name,
    start,
    current: start,
    target,
    unit,
  });
  const goals: Goal[] = [
    g("quran", "din", "Din", "Finish the Quran", 0, 30, "juz'"),
    g(BODY_GOAL.pullups, "body", "Sport", "Pull-ups in a row", 0, 15, "reps"),
    g(BODY_GOAL.dips, "body", "Sport", "Dips in a row", 0, 30, "reps"),
    g(BODY_GOAL.pushups, "body", "Sport", "Push-ups in a row", 0, 50, "reps"),
    g(BODY_GOAL.weight, "body", "Health", "Body weight", 78, 81, "kg"),
    g("efset", "english", "English", "EF SET score (B2)", 0, 51, "pts"),
    g("income", "money", "Money", "Income earned", 0, 1000, "$"),
    g("clients", "money", "Money", "Paying clients", 0, 3, "clients"),
    g("audits", "skill", "Skill", "Portfolio audits", 0, 5, "audits"),
    g("klaviyo", "skill", "Skill", "Klaviyo certification", 0, 1, "cert"),
  ];
  const ms = (month: 1 | 2 | 3, texts: string[]): Milestone[] =>
    texts.map((text, i) => ({ id: `m${month}-${i + 1}`, month, text, done: false }));
  const milestones = [
    ...ms(1, [
      "Take EF SET baseline",
      "Test max pull-ups / dips / push-ups",
      "Delete Instagram & TikTok + install blocker",
      "Quit cigarettes",
      "Finish Klaviyo Academy fundamentals",
      "Write 30 practice emails",
      "Read Atomic Habits",
    ]),
    ...ms(2, [
      "Create 5 brand audits",
      "Set up Upwork + LinkedIn in English",
      "Send 10 outreach messages daily",
      "Land first client",
      "Read $100M Offers",
    ]),
    ...ms(3, [
      "Send 20 outreach messages daily",
      "Get 2–3 paying clients",
      "Collect testimonials + 1 case study",
      "Re-test EF SET and body max reps",
    ]),
  ];
  return {
    version: DATA_VERSION,
    habits,
    goals,
    milestones,
    checks: {},
    reviews: {},
    bodyLogs: [],
    startDate: null,
    todos: [],
    categories: [],
  };
}

export const emptyReview = (): WeeklyReview => ({
  outreach: 0,
  deepWorkHours: 0,
  wentWell: "",
  didntWork: "",
  nextFocus: "",
  notes: "",
  plan: "",
});

export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
