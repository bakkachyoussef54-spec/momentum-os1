import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

export type Theme = "dark" | "light";

/** Separate from the data key so theme never touches tracked data. */
const THEME_KEY = "ninety-day-tracker-theme";

/** Recharts draws SVG attributes, which can't read CSS variables, so chart colours live here. */
export const CHART = {
  dark: {
    grid: "#1c212c",
    axis: "#6b7280",
    tooltipBg: "#151a24",
    tooltipBorder: "#272d3b",
    tooltipText: "#e6e8ee",
    cursor: "rgba(255,255,255,0.04)",
    barToday: "#22c55e",
    barStrong: "#16a34a",
    barBase: "#24523a",
  },
  light: {
    grid: "#eceef2",
    axis: "#8b93a1",
    tooltipBg: "#ffffff",
    tooltipBorder: "#e4e7ec",
    tooltipText: "#0f172a",
    cursor: "rgba(15,23,42,0.04)",
    barToday: "#16a34a",
    barStrong: "#22c55e",
    barBase: "#a7e3bd",
  },
} as const;

function initialTheme(): Theme {
  const attr = document.documentElement.dataset.theme;
  if (attr === "light" || attr === "dark") return attr;
  try {
    return localStorage.getItem(THEME_KEY) === "light" ? "light" : "dark";
  } catch {
    return "dark";
  }
}

interface ThemeCtx {
  theme: Theme;
  toggle: () => void;
  chart: (typeof CHART)[Theme];
}

const Ctx = createContext<ThemeCtx | null>(null);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState<Theme>(initialTheme);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", theme === "dark" ? "#0b0d12" : "#f6f7f9");
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch {
      /* preference just won't persist */
    }
  }, [theme]);

  const toggle = useCallback(() => setTheme((t) => (t === "dark" ? "light" : "dark")), []);
  const value = useMemo(() => ({ theme, toggle, chart: CHART[theme] }), [theme, toggle]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useTheme(): ThemeCtx {
  const c = useContext(Ctx);
  if (!c) throw new Error("useTheme must be used inside ThemeProvider");
  return c;
}
