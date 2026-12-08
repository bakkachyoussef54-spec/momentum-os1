import { addDays, type DateKey } from "./dates";
import { BODY_GOAL, emptyReview, type AppData, type BodyLog, type WeeklyReview } from "./defaults";

export function toggleCheck(d: AppData, habitId: string, day: DateKey): AppData {
  const cur = d.checks[day] ?? [];
  const next = cur.includes(habitId) ? cur.filter((id) => id !== habitId) : [...cur, habitId];
  const checks = { ...d.checks };
  if (next.length) checks[day] = next;
  else delete checks[day];
  return { ...d, checks };
}

export function patchReview(d: AppData, monday: DateKey, patch: Partial<WeeklyReview>): AppData {
  return { ...d, reviews: { ...d.reviews, [monday]: { ...emptyReview(), ...d.reviews[monday], ...patch } } };
}

export function setGoalValue(d: AppData, goalId: string, current: number): AppData {
  return { ...d, goals: d.goals.map((g) => (g.id === goalId ? { ...g, current } : g)) };
}

/** Saves a body log (one per date) and syncs the matching Body goals. */
export function saveBodyLog(d: AppData, log: BodyLog): AppData {
  const logs = [...d.bodyLogs.filter((l) => l.date !== log.date), log].sort((a, b) => a.date.localeCompare(b.date));
  const latestWeight = [...logs].reverse().find((l) => l.weight != null)?.weight ?? null;
  const goals = d.goals.map((g) => {
    if (g.id === BODY_GOAL.weight && log.weight != null && latestWeight != null) return { ...g, current: latestWeight };
    if (g.id === BODY_GOAL.pullups && log.pullups != null) return { ...g, current: Math.max(g.current, log.pullups) };
    if (g.id === BODY_GOAL.dips && log.dips != null) return { ...g, current: Math.max(g.current, log.dips) };
    if (g.id === BODY_GOAL.pushups && log.pushups != null) return { ...g, current: Math.max(g.current, log.pushups) };
    return g;
  });
  return { ...d, bodyLogs: logs, goals };
}

/** Remove checks for a deleted habit so stale ids don't linger. */
export function deleteHabit(d: AppData, habitId: string): AppData {
  const checks: AppData["checks"] = {};
  for (const [k, ids] of Object.entries(d.checks)) {
    const next = ids.filter((id) => id !== habitId);
    if (next.length) checks[k] = next;
  }
  return { ...d, habits: d.habits.filter((h) => h.id !== habitId), checks };
}

export const prevDay = (k: DateKey) => addDays(k, -1);
export const nextDay = (k: DateKey) => addDays(k, 1);
