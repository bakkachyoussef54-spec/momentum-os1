import { isDateKey } from "./dates";
import { AREA_IDS, DATA_VERSION, type AppData } from "./defaults";

type Result = { ok: true; data: AppData } | { ok: false; error: string };

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const isNum = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);
const isStr = (v: unknown): v is string => typeof v === "string";
const isNumOrNull = (v: unknown) => v === null || isNum(v);
const isArea = (v: unknown) => AREA_IDS.includes(v as never);

/** Strictly validates an unknown value (stored data or a restored backup) as AppData. */
export function validateData(raw: unknown): Result {
  const fail = (error: string): Result => ({ ok: false, error });
  if (!isObj(raw)) return fail("The file is not a JSON object.");
  if (raw.version !== DATA_VERSION) return fail(`Unsupported backup version (expected ${DATA_VERSION}).`);

  const { habits, goals, milestones, checks, reviews, bodyLogs } = raw;
  if (!Array.isArray(habits)) return fail("Missing habits list.");
  for (const h of habits) {
    if (!isObj(h) || !isStr(h.id) || !isStr(h.name) || !isArea(h.area))
      return fail("A habit has an invalid id, name or area.");
    if (!Array.isArray(h.days) || !h.days.every((d) => Number.isInteger(d) && d >= 0 && d <= 6))
      return fail(`Habit "${h.name}" has invalid weekdays.`);
  }
  if (!Array.isArray(goals)) return fail("Missing goals list.");
  for (const g of goals) {
    if (!isObj(g) || !isStr(g.id) || !isStr(g.name) || !isStr(g.unit) || !isArea(g.area))
      return fail("A goal has an invalid id, name, unit or area.");
    if (!isNum(g.start) || !isNum(g.current) || !isNum(g.target)) return fail(`Goal "${g.name}" has non-numeric values.`);
  }
  if (!Array.isArray(milestones)) return fail("Missing milestones list.");
  for (const m of milestones) {
    if (!isObj(m) || !isStr(m.id) || !isStr(m.text) || typeof m.done !== "boolean" || ![1, 2, 3].includes(m.month as number))
      return fail("A milestone is invalid.");
  }
  if (!isObj(checks)) return fail("Missing habit check-ins.");
  for (const [k, v] of Object.entries(checks)) {
    if (!isDateKey(k) || !Array.isArray(v) || !v.every(isStr)) return fail(`Invalid check-in entry for ${k}.`);
  }
  if (!isObj(reviews)) return fail("Missing weekly reviews.");
  for (const [k, r] of Object.entries(reviews)) {
    if (
      !isDateKey(k) ||
      !isObj(r) ||
      !isNum(r.outreach) ||
      !isNum(r.deepWorkHours) ||
      !isStr(r.wentWell) ||
      !isStr(r.didntWork) ||
      !isStr(r.nextFocus) ||
      (r.notes !== undefined && !isStr(r.notes)) ||
      (r.plan !== undefined && !isStr(r.plan))
    )
      return fail(`Invalid weekly review for ${k}.`);
  }
  if (!Array.isArray(bodyLogs)) return fail("Missing body log list.");
  for (const b of bodyLogs) {
    if (
      !isObj(b) ||
      !isStr(b.id) ||
      !isDateKey(b.date) ||
      !isNumOrNull(b.weight) ||
      !isNumOrNull(b.pullups) ||
      !isNumOrNull(b.dips) ||
      !isNumOrNull(b.pushups)
    )
      return fail("A body log entry is invalid.");
  }
  return { ok: true, data: raw as unknown as AppData };
}
