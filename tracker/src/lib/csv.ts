import { addDays, fmt, range } from "./dates";
import { type AppData } from "./defaults";
import { goalCategory } from "./categories";
import { dayStats, elapsedDays, goalProgress, isDone, isScheduled, isStrong, avgCompletion } from "./stats";

type Cell = string | number | null | undefined;

/** Quote per RFC 4180; neutralise user text that a spreadsheet would run as a formula. */
function esc(v: Cell): string {
  if (v == null) return "";
  if (typeof v === "number") return String(v);
  const s = /^[=+\-@\t\r]/.test(v) ? `'${v}` : v;
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

const table = (rows: Cell[][]) => rows.map((r) => r.map(esc).join(",")).join("\r\n");
const pct = (v: number | null) => (v == null ? "" : Math.round(v * 100));

export type CsvSection = "checkins" | "goals" | "body" | "reviews" | "milestones" | "todos";

export const CSV_SECTIONS: { id: CsvSection; label: string }[] = [
  { id: "checkins", label: "Daily check-ins" },
  { id: "goals", label: "Goals" },
  { id: "body", label: "Body log" },
  { id: "reviews", label: "Weekly reviews" },
  { id: "milestones", label: "Milestones" },
  { id: "todos", label: "To-do list" },
];

function rows(d: AppData, today: string, section: CsvSection): Cell[][] {
  switch (section) {
    case "checkins": {
      const head = ["Date", "Weekday", ...d.habits.map((h) => h.name), "Done", "Scheduled", "Completion %", "Strong day"];
      // 1 = done, 0 = missed, "rest" = not scheduled that weekday
      const body = elapsedDays(today).map((k) => {
        const s = dayStats(d, k);
        return [
          k,
          fmt(k, { weekday: "short" }),
          ...d.habits.map((h) => (isScheduled(h, k) ? (isDone(d, h.id, k) ? 1 : 0) : "rest")),
          s.done,
          s.total,
          Math.round(s.pct * 100),
          isStrong(d, k) ? "yes" : "no",
        ];
      });
      return [head, ...body];
    }
    case "goals":
      return [
        ["Category", "Goal", "Start", "Current", "Target", "Unit", "Progress %"],
        ...d.goals.map((g) => [goalCategory(g), g.name, g.start, g.current, g.target, g.unit, Math.round(goalProgress(g.start, g.current, g.target) * 100)]),
      ];
    case "body":
      return [
        ["Date", "Weight (kg)", "Max pull-ups", "Max dips", "Max push-ups"],
        ...[...d.bodyLogs].sort((a, b) => a.date.localeCompare(b.date)).map((l) => [l.date, l.weight, l.pullups, l.dips, l.pushups]),
      ];
    case "reviews":
      return [
        ["Week start", "Week end", "Completion %", "Outreach messages", "Deep work hours", "What went well", "What didn't work", "Main focus", "Notes", "Plan for next week"],
        ...Object.keys(d.reviews)
          .sort()
          .map((m) => {
            const r = d.reviews[m];
            const days = range(m, addDays(m, 6)).filter((k) => k <= today);
            return [m, addDays(m, 6), pct(avgCompletion(d, days)), r.outreach, r.deepWorkHours, r.wentWell, r.didntWork, r.nextFocus, r.notes ?? "", r.plan ?? ""];
          }),
      ];
    case "milestones":
      return [["Month", "Milestone", "Done"], ...d.milestones.map((m) => [m.month, m.text, m.done ? "yes" : "no"])];
    case "todos":
      return [["Title", "Due date", "Priority", "Done"], ...(d.todos ?? []).map((t) => [t.title, t.date ?? "", t.priority, t.done ? "yes" : "no"])];
  }
}

export function sectionCsv(d: AppData, today: string, section: CsvSection): string {
  return table(rows(d, today, section));
}

/** All sections in one file, each introduced by a "# Title" line. */
export function allCsv(d: AppData, today: string): string {
  return CSV_SECTIONS.map((s) => `# ${s.label}\r\n${sectionCsv(d, today, s.id)}`).join("\r\n\r\n");
}

export function downloadText(text: string, filename: string, type: string) {
  // BOM so Excel opens UTF-8 (accents, Arabic) correctly.
  const blob = new Blob([type.includes("csv") ? "\ufeff" + text : text], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
