import { addDays, fmtShort, minKey, range, weekday, weekStart, type DateKey } from "./dates";
import { PLAN_DAYS, PLAN_END, PLAN_START, type AppData, type Habit } from "./defaults";
import { avgCompletion, bestStreak, currentStreak, dayStats, elapsedDays, habitRate, isDone, isScheduled, isStrong } from "./stats";

/** Read-only aggregations built on the existing rules in stats.ts. */

export interface WeekSummary {
  n: number;
  monday: DateKey;
  label: string;
  range: string;
  pct: number | null;
  strongDays: number;
  trackedDays: number;
}

export function weeklyCompletion(d: AppData, today: DateKey): WeekSummary[] {
  if (today < PLAN_START) return [];
  const last = weekStart(minKey(today, PLAN_END));
  const out: WeekSummary[] = [];
  for (let m = weekStart(PLAN_START), n = 1; m <= last; m = addDays(m, 7), n++) {
    const days = range(m, addDays(m, 6)).filter((k) => k >= PLAN_START && k <= today && k <= PLAN_END);
    out.push({
      n,
      monday: m,
      label: `W${n}`,
      range: `${fmtShort(m)} – ${fmtShort(addDays(m, 6))}`,
      pct: avgCompletion(d, days),
      strongDays: days.filter((k) => isStrong(d, k)).length,
      trackedDays: days.length,
    });
  }
  return out;
}

export interface HabitInsight {
  habit: Habit;
  rate: number | null;
  rate30: number | null;
  current: number;
  best: number;
  done: number;
  missed: number;
  scheduled: number;
}

/** Finished plan days (today is excluded until it's over, matching the streak rule). */
const finishedDays = (today: DateKey) => elapsedDays(today).filter((k) => k < today);

export function habitInsights(d: AppData, today: DateKey): HabitInsight[] {
  const finished = finishedDays(today);
  return d.habits.map((h) => {
    const sched = finished.filter((k) => isScheduled(h, k));
    const done = elapsedDays(today).filter((k) => isScheduled(h, k) && isDone(d, h.id, k)).length;
    return {
      habit: h,
      rate: habitRate(d, h, today, PLAN_DAYS),
      rate30: habitRate(d, h, today, 30),
      current: currentStreak(d, h, today),
      best: bestStreak(d, h, today),
      done,
      missed: sched.filter((k) => !isDone(d, h.id, k)).length,
      scheduled: sched.length,
    };
  });
}

export function mostMissed(list: HabitInsight[]): HabitInsight | null {
  const ranked = [...list].filter((x) => x.missed > 0).sort((a, b) => b.missed - a.missed || (a.rate ?? 0) - (b.rate ?? 0));
  return ranked[0] ?? null;
}

export const WEEKDAY_ORDER = [1, 2, 3, 4, 5, 6, 0];
const WD_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

export interface WeekdayStat {
  wd: number;
  name: string;
  short: string;
  pct: number | null;
  days: number;
}

export function weekdayAverages(d: AppData, today: DateKey): WeekdayStat[] {
  const finished = finishedDays(today);
  return WEEKDAY_ORDER.map((wd) => {
    const days = finished.filter((k) => weekday(k) === wd);
    return { wd, name: WD_NAMES[wd], short: WD_NAMES[wd].slice(0, 3), pct: avgCompletion(d, days), days: days.length };
  });
}

export function bestWeekday(list: WeekdayStat[]): WeekdayStat | null {
  const ranked = list.filter((x) => x.pct != null).sort((a, b) => (b.pct ?? 0) - (a.pct ?? 0));
  return ranked[0] ?? null;
}

export function overview(d: AppData, today: DateKey) {
  const elapsed = elapsedDays(today);
  const finished = elapsed.filter((k) => k < today);
  const checkins = elapsed.reduce((n, k) => n + dayStats(d, k).done, 0);
  return {
    completion: avgCompletion(d, finished),
    strongDays: elapsed.filter((k) => isStrong(d, k)).length,
    perfectDays: elapsed.filter((k) => {
      const s = dayStats(d, k);
      return s.total > 0 && s.done === s.total;
    }).length,
    checkins,
    finishedDays: finished.length,
  };
}
