import { addDays, fmt, fmtShort, minKey, range, type DateKey } from "./dates";
import { AREAS, HABIT, PLAN_DAYS, PLAN_START, emptyReview, type AppData } from "./defaults";
import { avgCompletion, countDone, dayStats, isDone, isScheduled, isStrong, monthOfDate, outreachTarget, planDay } from "./stats";

/**
 * jsPDF's built-in fonts only cover Latin-1, so typographic characters are mapped to
 * ASCII and anything else outside Latin-1 becomes "?" instead of rendering as garbage.
 */
function clean(s: string): string {
  return s
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, "-")
    .replace(/\u2026/g, "...")
    .replace(/\u2265/g, ">=")
    .replace(/\u2192/g, "->")
    .replace(/[^\n\r\t\x20-\x7E\xA0-\xFF]/g, "?");
}

const hex = (c: string): [number, number, number] => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];

export async function exportWeekPdf(d: AppData, monday: DateKey, today: DateKey) {
  const { jsPDF } = await import("jspdf");
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  const W = 210;
  const M = 16;
  const inner = W - M * 2;
  let y = M;

  const days = range(monday, addDays(monday, 6));
  const counted = days.filter((k) => k >= PLAN_START && k <= today);
  const r = { ...emptyReview(), ...d.reviews[monday] };
  const target = outreachTarget(monday);
  const month = monthOfDate(monday < PLAN_START ? PLAN_START : monday);

  const ensure = (h: number) => {
    if (y + h > 297 - M) {
      doc.addPage();
      y = M;
    }
  };
  const text = (s: string, x: number, size: number, color = "#0f172a", style: "normal" | "bold" = "normal") => {
    doc.setFont("helvetica", style);
    doc.setFontSize(size);
    doc.setTextColor(...hex(color));
    doc.text(clean(s), x, y);
  };

  // Header band
  doc.setFillColor(...hex("#0b0d12"));
  doc.rect(0, 0, W, 34, "F");
  doc.setFillColor(...hex("#6366f1"));
  doc.roundedRect(M, 10, 12, 12, 3, 3, "F");
  doc.setDrawColor(255, 255, 255);
  doc.setLineWidth(1.1);
  doc.lines([[2.2, 2.2], [4.4, -4.6]], M + 3.2, 16.4);
  y = 15;
  text("Weekly review", M + 17, 16, "#ffffff", "bold");
  y = 21;
  text(`${fmt(monday, { month: "long", day: "numeric" })} - ${fmt(addDays(monday, 6), { month: "long", day: "numeric", year: "numeric" })}`, M + 17, 10, "#9ca3af");
  y = 17;
  doc.setFontSize(9);
  const dayLabel = `Day ${planDay(minKey(addDays(monday, 6), today))} / ${PLAN_DAYS}  ·  Month ${month.n}: ${month.theme}`;
  text(dayLabel, W - M - doc.getTextWidth(clean(dayLabel)), 9, "#9ca3af");
  y = 46;

  // Stat tiles
  const stats: [string, string][] = [
    ["Completion", `${Math.round((avgCompletion(d, counted) ?? 0) * 100)}%`],
    ["Fajr in jama'a", `${countDone(d, HABIT.fajr, counted)}/7`],
    ["5 prayers", `${countDone(d, HABIT.prayers, counted)}/7`],
    ["Workouts", `${countDone(d, HABIT.workout, counted)}/6`],
    ["Clean days", `${countDone(d, HABIT.clean, counted)}/7`],
    ["Strong days", `${counted.filter((k) => isStrong(d, k)).length}/7`],
  ];
  const tw = (inner - 5 * 3) / 6;
  stats.forEach(([label, value], i) => {
    const x = M + i * (tw + 3);
    doc.setFillColor(...hex("#f6f7f9"));
    doc.setDrawColor(...hex("#e6e8ec"));
    doc.setLineWidth(0.2);
    doc.roundedRect(x, y - 6, tw, 18, 2.5, 2.5, "FD");
    const yy = y;
    y = yy;
    text(label, x + 3, 7.5, "#5b6474");
    y = yy + 7.5;
    text(value, x + 3, 14, "#0f172a", "bold");
    y = yy;
  });
  y += 22;

  // Metrics
  const metric = (label: string, value: number, goal: number, unit: string, color: string, x: number, w: number) => {
    const yy = y;
    text(label, x, 9, "#334155", "bold");
    const v = `${value}${unit}${goal ? ` of ${goal}${unit}` : " (no target in Month 1)"}`;
    doc.setFontSize(9);
    text(v, x + w - doc.getTextWidth(clean(v)), 9, "#5b6474");
    y = yy + 3;
    doc.setFillColor(...hex("#eceef2"));
    doc.roundedRect(x, y, w, 2.6, 1.3, 1.3, "F");
    if (goal && value > 0) {
      doc.setFillColor(...hex(color));
      doc.roundedRect(x, y, Math.max(2.6, w * Math.min(1, value / goal)), 2.6, 1.3, 1.3, "F");
    }
    y = yy;
  };
  const half = (inner - 8) / 2;
  metric("Outreach messages", r.outreach, target, "", AREAS.money.color, M, half);
  metric("Deep work", r.deepWorkHours, 15, " h", AREAS.skill.color, M + half + 8, half);
  y += 14;

  // Habit grid
  text("Habits", M, 11, "#0f172a", "bold");
  y += 7;
  const nameW = 70;
  const colW = (inner - nameW) / 7;
  days.forEach((k, i) => {
    const label = fmt(k, { weekday: "short" });
    doc.setFontSize(8);
    text(label, M + nameW + i * colW + colW / 2 - doc.getTextWidth(label) / 2, 8, "#5b6474", "bold");
  });
  y += 2;
  for (const h of d.habits) {
    ensure(9);
    y += 6.5;
    doc.setDrawColor(...hex("#eceef2"));
    doc.setLineWidth(0.2);
    doc.line(M, y - 4.8, M + inner, y - 4.8);
    const name = doc.splitTextToSize(clean(h.name), nameW - 4)[0] as string;
    text(name, M, 9, "#0f172a");
    const color = hex(AREAS[h.area].color);
    days.forEach((k, i) => {
      const cx = M + nameW + i * colW + colW / 2;
      const cy = y - 1.2;
      if (k < PLAN_START || k > today) {
        doc.setFillColor(...hex("#eceef2"));
        doc.circle(cx, cy, 0.8, "F");
      } else if (!isScheduled(h, k)) {
        doc.setDrawColor(...hex("#d7dbe2"));
        doc.setLineDashPattern([0.6, 0.6], 0);
        doc.circle(cx, cy, 2, "S");
        doc.setLineDashPattern([], 0);
      } else if (isDone(d, h.id, k)) {
        doc.setFillColor(...color);
        doc.circle(cx, cy, 2.2, "F");
      } else {
        doc.setDrawColor(...color);
        doc.setLineWidth(0.4);
        doc.circle(cx, cy, 2, "S");
        doc.setLineWidth(0.2);
      }
    });
  }
  y += 6;
  ensure(8);
  doc.setFontSize(7.5);
  const daily = days
    .map((k) => (k < PLAN_START || k > today ? "-" : `${Math.round(dayStats(d, k).pct * 100)}%`))
    .map((v, i) => [v, M + nameW + i * colW + colW / 2] as const);
  text("Daily completion", M, 8, "#5b6474");
  daily.forEach(([v, cx]) => text(v, cx - doc.getTextWidth(v) / 2, 8, "#334155", "bold"));
  y += 5;
  text("Filled = done  ·  outline = missed  ·  dashed = rest day", M, 7.5, "#8b93a1");
  y += 10;

  // Reflection sections
  const sections: [string, string][] = [
    ["What went well?", r.wentWell],
    ["What didn't work, and why?", r.didntWork],
    ["Main focus for next week", r.nextFocus],
    ["Notes", r.notes ?? ""],
    ["Plan for next week", r.plan ?? ""],
  ];
  for (const [title, body] of sections) {
    ensure(16);
    text(title, M, 11, "#0f172a", "bold");
    y += 6;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    const lines = doc.splitTextToSize(clean(body.trim() || "Nothing written yet."), inner) as string[];
    for (const line of lines) {
      ensure(5.5);
      text(line, M, 10, body.trim() ? "#334155" : "#8b93a1");
      y += 5.2;
    }
    y += 5;
  }

  // Footer on every page
  const pages = doc.getNumberOfPages();
  for (let p = 1; p <= pages; p++) {
    doc.setPage(p);
    y = 297 - 8;
    text(`90-Day Tracker  ·  exported ${fmtShort(today)}`, M, 7.5, "#8b93a1");
    const pg = `${p} / ${pages}`;
    doc.setFontSize(7.5);
    text(pg, W - M - doc.getTextWidth(pg), 7.5, "#8b93a1");
  }

  doc.save(`weekly-review-${monday}.pdf`);
}

