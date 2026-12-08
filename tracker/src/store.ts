import { useCallback, useEffect, useState } from "react";
import { defaultState, type Habit, type State } from "./data";

const KEY = "ninety-day-tracker:v1";

// ---------- dates (local calendar days as YYYY-MM-DD) ----------
export function toKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function fromKey(k: string): Date {
  const [y, m, d] = k.split("-").map(Number);
  return new Date(y, m - 1, d);
}

export function addDays(k: string, n: number): string {
  const d = fromKey(k);
  d.setDate(d.getDate() + n);
  return toKey(d);
}

export function diffDays(a: string, b: string): number {
  return Math.round((fromKey(a).getTime() - fromKey(b).getTime()) / 86_400_000);
}

export function todayKey(): string {
  return toKey(new Date());
}

/** Monday of the week containing k. */
export function weekStart(k: string): string {
  const dow = fromKey(k).getDay();
  return addDays(k, dow === 0 ? -6 : 1 - dow);
}

export function fmt(k: string, opts: Intl.DateTimeFormatOptions = { weekday: "short", day: "numeric", month: "short" }) {
  return fromKey(k).toLocaleDateString("en-GB", opts);
}

// ---------- plan helpers ----------
export function dayNumber(s: State, k: string): number {
  return diffDays(k, s.startDate) + 1;
}

export function totalDays(s: State): number {
  return diffDays(s.endDate, s.startDate) + 1;
}

export function planMonth(s: State, k: string): 1 | 2 | 3 {
  const n = dayNumber(s, k);
  return n <= 30 ? 1 : n <= 60 ? 2 : 3;
}

export function scheduled(h: Habit, k: string): boolean {
  return h.days.includes(fromKey(k).getDay());
}

export function dayScore(s: State, k: string): { done: number; total: number; pct: number } {
  const due = s.habits.filter((h) => scheduled(h, k));
  const checked = new Set(s.checks[k] ?? []);
  const done = due.filter((h) => checked.has(h.id)).length;
  return { done, total: due.length, pct: due.length ? done / due.length : 0 };
}

/** Consecutive completed scheduled days; today only counts once checked. */
export function streak(s: State, habitId: string, today: string): number {
  const h = s.habits.find((x) => x.id === habitId);
  if (!h) return 0;
  let n = 0;
  let k = today;
  if (!(s.checks[k] ?? []).includes(habitId)) k = addDays(k, -1);
  while (k >= s.startDate) {
    if (scheduled(h, k)) {
      if ((s.checks[k] ?? []).includes(habitId)) n++;
      else break;
    }
    k = addDays(k, -1);
  }
  return n;
}

export function bestStreak(s: State, habitId: string, today: string): number {
  const h = s.habits.find((x) => x.id === habitId);
  if (!h) return 0;
  let best = 0;
  let run = 0;
  for (let k = s.startDate; k <= today; k = addDays(k, 1)) {
    if (!scheduled(h, k)) continue;
    if ((s.checks[k] ?? []).includes(habitId)) best = Math.max(best, ++run);
    else if (k !== today) run = 0;
  }
  return best;
}

export function habitRate(s: State, habitId: string, from: string, to: string): number {
  const h = s.habits.find((x) => x.id === habitId);
  if (!h) return 0;
  let due = 0;
  let done = 0;
  for (let k = from; k <= to; k = addDays(k, 1)) {
    if (!scheduled(h, k)) continue;
    due++;
    if ((s.checks[k] ?? []).includes(habitId)) done++;
  }
  return due ? done / due : 0;
}

export function uid(): string {
  return Math.random().toString(36).slice(2, 10);
}

// ---------- persistence ----------
function load(): State {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as State;
      if (parsed?.version === 1) return parsed;
    }
  } catch {
    /* corrupted storage falls back to the default plan */
  }
  return defaultState();
}

export function useStore() {
  const [state, setState] = useState<State>(load);

  useEffect(() => {
    localStorage.setItem(KEY, JSON.stringify(state));
  }, [state]);

  const update = useCallback((fn: (draft: State) => void) => {
    setState((prev) => {
      const next = structuredClone(prev);
      fn(next);
      return next;
    });
  }, []);

  const replace = useCallback((s: State) => setState(s), []);

  return { state, update, replace };
}
