import { useEffect, useSyncExternalStore } from "react";

/**
 * A 25-minute focus timer. State lives at module level so it keeps running while you move
 * between pages. It is not saved: it never touches tracked data.
 */
export const FOCUS_SECONDS = 25 * 60;

interface TimerState {
  /** Seconds left when paused/idle. */
  remaining: number;
  /** Epoch ms when the running session ends; null when not running. */
  endsAt: number | null;
  finished: boolean;
}

let state: TimerState = { remaining: FOCUS_SECONDS, endsAt: null, finished: false };
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());
const set = (next: TimerState) => {
  state = next;
  emit();
};

const left = (s: TimerState, now = Date.now()) => (s.endsAt == null ? s.remaining : Math.max(0, Math.ceil((s.endsAt - now) / 1000)));

let ticker: number | undefined;
function ensureTicker() {
  if (ticker != null || state.endsAt == null) return;
  ticker = window.setInterval(() => {
    if (state.endsAt == null) {
      window.clearInterval(ticker);
      ticker = undefined;
      return;
    }
    if (left(state) === 0) {
      window.clearInterval(ticker);
      ticker = undefined;
      set({ remaining: 0, endsAt: null, finished: true });
    } else emit();
  }, 250);
}

export const focusTimer = {
  start() {
    const from = state.finished || left(state) === 0 ? FOCUS_SECONDS : left(state);
    set({ remaining: from, endsAt: Date.now() + from * 1000, finished: false });
    ensureTicker();
  },
  pause() {
    set({ remaining: left(state), endsAt: null, finished: false });
  },
  reset() {
    set({ remaining: FOCUS_SECONDS, endsAt: null, finished: false });
  },
};

let snapshot = { seconds: left(state), running: state.endsAt != null, finished: state.finished };
function getSnapshot() {
  const seconds = left(state);
  const running = state.endsAt != null;
  if (seconds !== snapshot.seconds || running !== snapshot.running || state.finished !== snapshot.finished)
    snapshot = { seconds, running, finished: state.finished };
  return snapshot;
}

export function useFocusTimer() {
  const snap = useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => void listeners.delete(l);
    },
    getSnapshot,
    getSnapshot,
  );
  useEffect(() => ensureTicker(), []);
  return snap;
}

export const fmtClock = (s: number) => `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
