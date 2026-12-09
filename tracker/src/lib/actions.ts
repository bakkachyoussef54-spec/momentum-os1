import { addDays, type DateKey } from "./dates";
import { BODY_GOAL, defaultData, emptyReview, uid, type AppData, type BodyLog, type Goal, type Habit, type Milestone, type Todo, type WeeklyReview } from "./defaults";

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

export function upsertHabit(d: AppData, h: Habit): AppData {
  return { ...d, habits: d.habits.some((x) => x.id === h.id) ? d.habits.map((x) => (x.id === h.id ? h : x)) : [...d.habits, h] };
}

export function upsertGoal(d: AppData, g: Goal): AppData {
  return { ...d, goals: d.goals.some((x) => x.id === g.id) ? d.goals.map((x) => (x.id === g.id ? g : x)) : [...d.goals, g] };
}

export function deleteGoal(d: AppData, goalId: string): AppData {
  return { ...d, goals: d.goals.filter((g) => g.id !== goalId) };
}

/** Moves a habit by `delta` places; order only affects display, never check-ins. */
export function moveHabit(d: AppData, habitId: string, delta: number): AppData {
  const i = d.habits.findIndex((h) => h.id === habitId);
  const j = i + delta;
  if (i < 0 || j < 0 || j >= d.habits.length) return d;
  const habits = [...d.habits];
  [habits[i], habits[j]] = [habits[j], habits[i]];
  return { ...d, habits };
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

/* ---------- Plan start ---------- */

export const setStartDate = (d: AppData, startDate: DateKey | null): AppData => ({ ...d, startDate });

/**
 * Reset to the default plan: clears check-ins, reviews and body logs, restores the default
 * habits, goals and milestones, and un-starts the plan (Day 1). The to-do list and custom goal
 * categories aren't part of the plan, so they're kept.
 */
export function resetPlan(d: AppData): AppData {
  return { ...defaultData(), todos: d.todos ?? [], categories: d.categories ?? [] };
}

/* ---------- To-do ---------- */

export function addTodo(d: AppData, t: Omit<Todo, "id" | "done" | "createdAt">): AppData {
  const todo: Todo = { ...t, id: uid(), done: false, createdAt: Date.now() };
  return { ...d, todos: [...(d.todos ?? []), todo] };
}

export const toggleTodo = (d: AppData, id: string): AppData => ({
  ...d,
  todos: (d.todos ?? []).map((t) => (t.id === id ? { ...t, done: !t.done } : t)),
});

export const deleteTodo = (d: AppData, id: string): AppData => ({ ...d, todos: (d.todos ?? []).filter((t) => t.id !== id) });

export const updateTodo = (d: AppData, id: string, patch: Partial<Pick<Todo, "title" | "date" | "priority">>): AppData => ({
  ...d,
  todos: (d.todos ?? []).map((t) => (t.id === id ? { ...t, ...patch } : t)),
});

/* ---------- Monthly milestones ---------- */

export const toggleMilestone = (d: AppData, id: string): AppData => ({
  ...d,
  milestones: d.milestones.map((m) => (m.id === id ? { ...m, done: !m.done } : m)),
});

export function addMilestone(d: AppData, month: 1 | 2 | 3, text: string): AppData {
  return { ...d, milestones: [...d.milestones, { id: uid(), month, text, done: false }] };
}

export const updateMilestone = (d: AppData, id: string, patch: Partial<Pick<Milestone, "text" | "month" | "done">>): AppData => ({
  ...d,
  milestones: d.milestones.map((m) => (m.id === id ? { ...m, ...patch } : m)),
});

export const deleteMilestone = (d: AppData, id: string): AppData => ({ ...d, milestones: d.milestones.filter((m) => m.id !== id) });

/* ---------- Goal categories ---------- */

export function addCategory(d: AppData, name: string): AppData {
  const list = d.categories ?? [];
  return list.some((c) => c.toLowerCase() === name.toLowerCase()) ? d : { ...d, categories: [...list, name] };
}
