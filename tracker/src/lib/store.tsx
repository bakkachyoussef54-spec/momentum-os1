import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { defaultData, type AppData } from "./defaults";
import { toKey, type DateKey } from "./dates";
import { validateData } from "./validate";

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
  const value = useMemo(() => ({ data, update, replace: setData, today }), [data, update, today]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore(): Store {
  const s = useContext(Ctx);
  if (!s) throw new Error("useStore must be used inside StoreProvider");
  return s;
}
