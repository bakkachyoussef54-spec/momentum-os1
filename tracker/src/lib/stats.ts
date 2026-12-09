import { addDays, diffDays, maxKey, minKey, range, weekday, type DateKey } from "./dates";
import { MONTHS, PLAN_DAYS, PLAN_END, PLAN_START, type AppData, type Habit } from "./defaults";

export const isScheduled = (h: Habit, day: DateKey) => h.days.includes(weekday(day));
export const isDone = (d: AppData, habitId: string, day: DateKey) => d.checks[day]?.includes(habitId) ?? false;

export function dayStats(d: AppData, day: DateKey) {
  const scheduled = d.habits.filter((h) => isScheduled(h, day));
  const done = scheduled.filter((h) => isDone(d, h.id, day)).length;
  const total = scheduled.length;
  return { done, total, pct: total ? done / total : 0 };
}

/** ≥7 of 8 scheduled habits, proportionally for days with fewer scheduled. */
export function isStrong(d: AppData, day: DateKey) {
  const s = dayStats(d, day);
  return s.total > 0 && s.pct >= 7 / 8 - 1e-9;
}

/** Plan days from the start through today (empty before the plan starts). */
export function elapsedDays(today: DateKey): DateKey[] {
  return today < PLAN_START ? [] : range(PLAN_START, minKey(today, PLAN_END));
}

export function currentStreak(d: AppData, h: Habit, today: DateKey): number {
  let n = 0;
  for (let k = today; k >= PLAN_START; k = addDays(k, -1)) {
    if (!isScheduled(h, k)) continue; // rest days never break a streak
    if (isDone(d, h.id, k)) n++;
    else if (k === today) continue; // today only breaks it once it's over
    else break;
  }
  return n;
}

export function bestStreak(d: AppData, h: Habit, today: DateKey): number {
  let best = 0;
  let run = 0;
  for (const k of elapsedDays(today)) {
    if (!isScheduled(h, k)) continue;
    if (isDone(d, h.id, k)) best = Math.max(best, ++run);
    else if (k !== today) run = 0;
  }
  return best;
}

/** Share of scheduled days done over the last n days; an unfinished today doesn't count against it. */
export function habitRate(d: AppData, h: Habit, today: DateKey, n = 30): number | null {
  if (today < PLAN_START) return null;
  const from = maxKey(PLAN_START, addDays(today, -(n - 1)));
  let sched = 0;
  let done = 0;
  for (const k of range(from, minKey(today, PLAN_END))) {
    if (!isScheduled(h, k)) continue;
    const ok = isDone(d, h.id, k);
    if (k === today && !ok) continue;
    sched++;
    if (ok) done++;
  }
  return sched ? done / sched : null;
}

/** Mean daily completion, ignoring days before the start date. */
export function avgCompletion(d: AppData, days: DateKey[]): number | null {
  const valid = days.filter((k) => k >= PLAN_START && dayStats(d, k).total > 0);
  if (!valid.length) return null;
  return valid.reduce((s, k) => s + dayStats(d, k).pct, 0) / valid.length;
}

/** Strong-day share over finished days, plus today once it's already strong. */
export function strongShare(d: AppData, today: DateKey): number | null {
  const valid = elapsedDays(today).filter(
    (k) => dayStats(d, k).total > 0 && (k < today || isStrong(d, k)),
  );
  if (!valid.length) return null;
  return valid.filter((k) => isStrong(d, k)).length / valid.length;
}

export function planDay(today: DateKey) {
  // Floor of 1: before the plan starts (or with a future start date) the header still reads Day 1.
  return Math.max(1, Math.min(PLAN_DAYS, diffDays(PLAN_START, today) + 1));
}

export function monthFor(dayNumber: number) {
  return MONTHS.find((m) => dayNumber >= m.from && dayNumber <= m.to) ?? (dayNumber < 1 ? MONTHS[0] : MONTHS[2]);
}

export const monthOfDate = (k: DateKey) => monthFor(diffDays(PLAN_START, k) + 1);

/** Weekly outreach target depends on the plan month the week starts in. */
export function outreachTarget(weekMonday: DateKey): number {
  const m = monthOfDate(maxKey(weekMonday, PLAN_START)).n;
  return m === 1 ? 0 : m === 2 ? 50 : 100;
}

export function countDone(d: AppData, habitId: string, days: DateKey[]) {
  return days.filter((k) => k >= PLAN_START && isDone(d, habitId, k)).length;
}

/** Empty periods read as 0%; callers add a label explaining why. */
export const fmtPct = (v: number | null) => `${Math.round((v ?? 0) * 100)}%`;

export function goalProgress(start: number, current: number, target: number) {
  if (target === start) return current >= target ? 1 : 0;
  return Math.max(0, Math.min(1, (current - start) / (target - start)));
}
