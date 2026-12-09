import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

export type Theme = "dark" | "light";

/** Separate from the data key so theme never touches tracked data. */
const THEME_KEY = "ninety-day-tracker-theme";

/**
 * Recharts draws SVG attributes, which can't read CSS variables, so chart colours live here.
 * `url(#ndt-*)` values point at gradients defined once in <SvgDefs /> (components/SvgDefs.tsx).
 */
export const CHART = {
  dark: {
    grid: "rgba(148,163,184,0.08)",
    axis: "#7c859c",
    tooltipBg: "rgba(10,14,32,0.94)",
    tooltipBorder: "rgba(255,255,255,0.10)",
    tooltipText: "#e8ecf6",
    cursor: "rgba(255,255,255,0.04)",
    track: "rgba(148,163,184,0.12)",
    barToday: "url(#ndt-bar-hi)",
    barStrong: "url(#ndt-bar)",
    barBase: "url(#ndt-bar-lo)",
    /** Solid colour for thin lines: a gradient on a zero-height line doesn't render. */
    ref: "#8b5cf6",
    blue: "#3b82f6",
    purple: "#8b5cf6",
    orange: "#f97316",
  },
  light: {
    grid: "rgba(15,23,42,0.06)",
    axis: "#7a8399",
    tooltipBg: "rgba(255,255,255,0.96)",
    tooltipBorder: "rgba(15,23,42,0.08)",
    tooltipText: "#0f172a",
    cursor: "rgba(15,23,42,0.04)",
    track: "rgba(15,23,42,0.07)",
    barToday: "url(#ndt-bar-hi)",
    barStrong: "url(#ndt-bar)",
    barBase: "url(#ndt-bar-lo-light)",
    ref: "#7c3aed",
    blue: "#2563eb",
    purple: "#7c3aed",
    orange: "#ea580c",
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
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", theme === "dark" ? "#050816" : "#eef1f8");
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
