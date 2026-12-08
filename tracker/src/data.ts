export type Area = "Din" | "Body" | "English" | "Money" | "Skill" | "Discipline";

export interface Habit {
  id: string;
  name: string;
  area: Area;
  /** 0 = Sunday … 6 = Saturday */
  days: number[];
}

export interface Goal {
  id: string;
  area: Area;
  title: string;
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

export interface WeekLog {
  outreach: number;
  deepHours: number;
  wins: string;
  lessons: string;
  focus: string;
}

export interface BodyEntry {
  date: string;
  weight?: number;
  pullups?: number;
  dips?: number;
  pushups?: number;
}

export interface State {
  version: 1;
  startDate: string;
  endDate: string;
  habits: Habit[];
  checks: Record<string, string[]>;
  goals: Goal[];
  milestones: Milestone[];
  weeks: Record<string, WeekLog>;
  body: BodyEntry[];
}

export const AREAS: Area[] = ["Din", "Body", "English", "Money", "Skill", "Discipline"];

export const AREA_COLORS: Record<Area, string> = {
  Din: "#34d399",
  Body: "#f97316",
  English: "#60a5fa",
  Money: "#facc15",
  Skill: "#a78bfa",
  Discipline: "#f472b6",
};

const ALL = [0, 1, 2, 3, 4, 5, 6];

export const MONTH_THEMES: Record<1 | 2 | 3, string> = {
  1: "Build the foundation",
  2: "Portfolio & first client",
  3: "Make money",
};

export function defaultState(): State {
  return {
    version: 1,
    startDate: "2026-12-08",
    endDate: "2027-03-07",
    habits: [
      { id: "fajr", name: "Fajr in jama'a", area: "Din", days: ALL },
      { id: "salat", name: "5 prayers on time", area: "Din", days: ALL },
      { id: "quran", name: "Quran (15 min)", area: "Din", days: ALL },
      { id: "sport", name: "Calisthenics workout", area: "Body", days: [1, 2, 3, 4, 5, 6] },
      { id: "cold", name: "Cold shower", area: "Discipline", days: ALL },
      { id: "deep", name: "Deep work (5h)", area: "Skill", days: [1, 2, 3, 4, 5, 6] },
      { id: "english", name: "English (60 min)", area: "English", days: ALL },
      { id: "clean", name: "Clean: no porn / scroll / cigarette", area: "Discipline", days: ALL },
    ],
    checks: {},
    goals: [
      { id: "g-quran", area: "Din", title: "Finish the Quran (juz')", start: 0, current: 0, target: 30, unit: "juz'" },
      { id: "g-pull", area: "Body", title: "Strict pull-ups in a row", start: 0, current: 0, target: 15, unit: "reps" },
      { id: "g-dips", area: "Body", title: "Dips in a row", start: 0, current: 0, target: 30, unit: "reps" },
      { id: "g-push", area: "Body", title: "Push-ups in a row", start: 0, current: 0, target: 50, unit: "reps" },
      { id: "g-weight", area: "Body", title: "Body weight (lean)", start: 78, current: 78, target: 81, unit: "kg" },
      { id: "g-efset", area: "English", title: "EF SET score (51+ = B2)", start: 0, current: 0, target: 51, unit: "pts" },
      { id: "g-income", area: "Money", title: "Income earned", start: 0, current: 0, target: 1000, unit: "$" },
      { id: "g-clients", area: "Money", title: "Paying clients", start: 0, current: 0, target: 3, unit: "clients" },
      { id: "g-audits", area: "Skill", title: "Portfolio audits done", start: 0, current: 0, target: 5, unit: "audits" },
      { id: "g-klaviyo", area: "Skill", title: "Klaviyo certification", start: 0, current: 0, target: 1, unit: "cert" },
    ],
    milestones: [
      { id: "m1-1", month: 1, text: "Take the EF SET test (baseline)", done: false },
      { id: "m1-2", month: 1, text: "Test max pull-ups / dips / push-ups (baseline)", done: false },
      { id: "m1-3", month: 1, text: "Delete Instagram & TikTok, install a blocker", done: false },
      { id: "m1-4", month: 1, text: "Quit cigarettes (set the date and hold it)", done: false },
      { id: "m1-5", month: 1, text: "Finish Klaviyo Academy fundamentals", done: false },
      { id: "m1-6", month: 1, text: "Write 30 practice emails", done: false },
      { id: "m1-7", month: 1, text: "Read Atomic Habits", done: false },
      { id: "m2-1", month: 2, text: "Create 5 brand audits for the portfolio", done: false },
      { id: "m2-2", month: 2, text: "Set up Upwork + LinkedIn profiles in English", done: false },
      { id: "m2-3", month: 2, text: "Send 10 outreach messages every day", done: false },
      { id: "m2-4", month: 2, text: "Land the first client", done: false },
      { id: "m2-5", month: 2, text: "Read $100M Offers", done: false },
      { id: "m3-1", month: 3, text: "Send 20 outreach messages every day", done: false },
      { id: "m3-2", month: 3, text: "Get 2–3 paying clients", done: false },
      { id: "m3-3", month: 3, text: "Collect testimonials + 1 case study", done: false },
      { id: "m3-4", month: 3, text: "Re-test EF SET and body max reps", done: false },
    ],
    weeks: {},
    body: [],
  };
}

/** Weekly outreach target by plan month. */
export function outreachTarget(month: number): number {
  return month === 1 ? 0 : month === 2 ? 50 : 100;
}
