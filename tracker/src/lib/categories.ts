import type { AppData, AreaId, Goal } from "./defaults";

/** Built-in goal categories, in dropdown order. "Custom" opens a field to create a new one. */
export const BUILTIN_CATEGORIES = ["Sport", "Din", "Focus", "Health", "Skill", "Money", "Discipline", "English", "None"] as const;
export const CUSTOM = "Custom";

const COLORS: Record<string, string> = {
  Sport: "#f97316",
  Din: "#34d399",
  Focus: "#818cf8",
  Health: "#f43f5e",
  Skill: "#a78bfa",
  Money: "#facc15",
  Discipline: "#f472b6",
  English: "#60a5fa",
  None: "#94a3b8",
};
const CUSTOM_PALETTE = ["#22d3ee", "#a3e635", "#fb7185", "#e879f9", "#2dd4bf", "#fbbf24", "#38bdf8", "#c084fc"];

export function categoryColor(name: string): string {
  if (COLORS[name]) return COLORS[name];
  let h = 0;
  for (const ch of name) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return CUSTOM_PALETTE[h % CUSTOM_PALETTE.length];
}

// Goals saved before categories existed are shown under the category matching their area.
const FROM_AREA: Record<AreaId, string> = {
  din: "Din",
  body: "Sport",
  english: "English",
  money: "Money",
  skill: "Skill",
  discipline: "Discipline",
};

export const goalCategory = (g: Goal): string => g.category ?? (g.id === "weight" ? "Health" : FROM_AREA[g.area]);

/** Keeps the legacy `area` field sensible for a category (it's still exported in backups). */
export function areaForCategory(category: string, fallback: AreaId): AreaId {
  const map: Record<string, AreaId> = {
    Din: "din",
    Sport: "body",
    Health: "body",
    English: "english",
    Money: "money",
    Skill: "skill",
    Focus: "skill",
    Discipline: "discipline",
  };
  return map[category] ?? fallback;
}

/** Built-ins plus the user's own categories, de-duplicated, for dropdowns and filters. */
export function allCategories(d: AppData): string[] {
  const custom = (d.categories ?? []).filter((c) => !BUILTIN_CATEGORIES.some((b) => b.toLowerCase() === c.toLowerCase()));
  return [...BUILTIN_CATEGORIES.filter((c) => c !== "None"), ...custom, "None"];
}
