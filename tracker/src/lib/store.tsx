import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { defaultData, setPlanStart, type AppData } from "./defaults";
import { toKey, type DateKey } from "./dates";
import { normalizeData, validateData } from "./validate";

export const STORAGE_KEY = "ninety-day-tracker";

function load(): AppData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const res = validateData(JSON.parse(raw));
      if (res.ok) return res.data;
    }
  } catch {
    /* corrupt storage falls back to defaults */
  }
  return defaultData();
}

interface Store {
  data: AppData;
  update: (fn: (d: AppData) => AppData) => void;
  replace: (d: AppData) => void;
  today: DateKey;
  /** False until the user presses Start or checks in for the first time. */
  started: boolean;
}

const Ctx = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<AppData>(load);
  const [today, setToday] = useState(() => toKey(new Date()));

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {
      /* storage full or unavailable: keep working in memory */
    }
  }, [data]);

  // Roll "today" over at local midnight.
  useEffect(() => {
    const id = window.setInterval(() => setToday(toKey(new Date())), 30_000);
    return () => window.clearInterval(id);
  }, []);

  const update = useCallback((fn: (d: AppData) => AppData) => setData(fn), []);
  const replace = useCallback((d: AppData) => setData(normalizeData(d)), []);

  // Runs during render, before any child reads PLAN_START. An unstarted plan floats on today.
  const started = data.startDate != null;
  setPlanStart(data.startDate ?? today);

  const value = useMemo(() => ({ data, update, replace, today, started }), [data, update, replace, today, started]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore(): Store {
  const s = useContext(Ctx);
  if (!s) throw new Error("useStore must be used inside StoreProvider");
  return s;
}
