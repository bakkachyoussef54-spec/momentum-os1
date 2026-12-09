import { addDays, fmtShort, minKey, range, weekStart, type DateKey } from "./dates";
import { PLAN_END, PLAN_START, type AppData } from "./defaults";
import { dayStats, isStrong } from "./stats";

/**
 * Productivity for a day: scheduled habits plus to-dos due that day.
 * Display only. Strong Days, streaks and the heatmap stay habit-based (stats.ts).
 */
export function dayProgress(d: AppData, k: DateKey) {
  const habits = dayStats(d, k);
  const todos = (d.todos ?? []).filter((t) => t.date === k);
  const todosDone = todos.filter((t) => t.done).length;
  const done = habits.done + todosDone;
  const total = habits.total + todos.length;
  return {
    done,
    total,
    pct: total ? done / total : 0,
    habits: { done: habits.done, total: habits.total },
    todos: { done: todosDone, total: todos.length },
  };
}

/** Mean daily productivity over plan days that had anything to do. */
export function avgProgress(d: AppData, days: DateKey[]): number | null {
  const valid = days.filter((k) => k >= PLAN_START && dayProgress(d, k).total > 0);
  if (!valid.length) return null;
  return valid.reduce((s, k) => s + dayProgress(d, k).pct, 0) / valid.length;
}

export function weeklyProgress(d: AppData, today: DateKey) {
  if (today < PLAN_START) return [];
  const last = weekStart(minKey(today, PLAN_END));
  const out = [];
  for (let m = weekStart(PLAN_START), n = 1; m <= last; m = addDays(m, 7), n++) {
    const days = range(m, addDays(m, 6)).filter((k) => k >= PLAN_START && k <= today && k <= PLAN_END);
    out.push({
      n,
      monday: m,
      label: `W${n}`,
      range: `${fmtShort(m)} – ${fmtShort(addDays(m, 6))}`,
      pct: avgProgress(d, days),
      strongDays: days.filter((k) => isStrong(d, k)).length,
      trackedDays: days.length,
    });
  }
  return out;
}
