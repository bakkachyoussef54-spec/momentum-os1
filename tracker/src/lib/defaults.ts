import type { DateKey } from "./dates";

export const PLAN_START: DateKey = "2026-12-08";
export const PLAN_END: DateKey = "2027-03-07";
export const PLAN_DAYS = 90;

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
}

export interface Goal {
  id: string;
  area: AreaId;
  name: string;
  start: number;
  current: number;
  target: number;
  unit: string;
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
    { id: HABIT.fajr, name: "Fajr in jama'a", area: "din", days: EVERY_DAY },
    { id: HABIT.prayers, name: "5 prayers on time", area: "din", days: EVERY_DAY },
    { id: "quran", name: "Quran (15 min)", area: "din", days: EVERY_DAY },
    { id: HABIT.workout, name: "Calisthenics workout", area: "body", days: MON_SAT },
    { id: "cold", name: "Cold shower", area: "discipline", days: EVERY_DAY },
    { id: HABIT.deepWork, name: "Deep work (5h)", area: "skill", days: MON_SAT },
    { id: "english", name: "English (60 min)", area: "english", days: EVERY_DAY },
    { id: HABIT.clean, name: "Clean: no porn / scroll / cigarette", area: "discipline", days: EVERY_DAY },
  ];
  const g = (id: string, area: AreaId, name: string, start: number, target: number, unit: string): Goal => ({
    id,
    area,
    name,
    start,
    current: start,
    target,
    unit,
  });
  const goals: Goal[] = [
    g("quran", "din", "Finish the Quran", 0, 30, "juz'"),
    g(BODY_GOAL.pullups, "body", "Pull-ups in a row", 0, 15, "reps"),
    g(BODY_GOAL.dips, "body", "Dips in a row", 0, 30, "reps"),
    g(BODY_GOAL.pushups, "body", "Push-ups in a row", 0, 50, "reps"),
    g(BODY_GOAL.weight, "body", "Body weight", 78, 81, "kg"),
    g("efset", "english", "EF SET score (B2)", 0, 51, "pts"),
    g("income", "money", "Income earned", 0, 1000, "$"),
    g("clients", "money", "Paying clients", 0, 3, "clients"),
    g("audits", "skill", "Portfolio audits", 0, 5, "audits"),
    g("klaviyo", "skill", "Klaviyo certification", 0, 1, "cert"),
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
  return { version: DATA_VERSION, habits, goals, milestones, checks: {}, reviews: {}, bodyLogs: [] };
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
