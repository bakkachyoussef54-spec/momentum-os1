/** All dates are local-timezone YYYY-MM-DD keys. */
export type DateKey = string;

export function toKey(d: Date): DateKey {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function parseKey(key: DateKey): Date {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(y, m - 1, d);
}

export function isDateKey(v: unknown): v is DateKey {
  if (typeof v !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return false;
  return toKey(parseKey(v)) === v;
}

export function addDays(key: DateKey, n: number): DateKey {
  const d = parseKey(key);
  d.setDate(d.getDate() + n);
  return toKey(d);
}

/** Whole calendar days from a to b (DST-safe). */
export function diffDays(a: DateKey, b: DateKey): number {
  const pa = parseKey(a);
  const pb = parseKey(b);
  const ua = Date.UTC(pa.getFullYear(), pa.getMonth(), pa.getDate());
  const ub = Date.UTC(pb.getFullYear(), pb.getMonth(), pb.getDate());
  return Math.round((ub - ua) / 86_400_000);
}

/** 0 = Sunday … 6 = Saturday */
export function weekday(key: DateKey): number {
  return parseKey(key).getDay();
}

/** Monday of the week containing key. */
export function weekStart(key: DateKey): DateKey {
  return addDays(key, -((weekday(key) + 6) % 7));
}

export function range(from: DateKey, to: DateKey): DateKey[] {
  const out: DateKey[] = [];
  for (let k = from; k <= to; k = addDays(k, 1)) out.push(k);
  return out;
}

export const minKey = (a: DateKey, b: DateKey) => (a < b ? a : b);
export const maxKey = (a: DateKey, b: DateKey) => (a > b ? a : b);

export function fmt(key: DateKey, opts: Intl.DateTimeFormatOptions): string {
  return parseKey(key).toLocaleDateString(undefined, opts);
}

export const fmtShort = (key: DateKey) => fmt(key, { month: "short", day: "numeric" });
export const fmtLong = (key: DateKey) => fmt(key, { weekday: "long", month: "long", day: "numeric" });
export const fmtWeekdayShort = (key: DateKey) => fmt(key, { weekday: "short" });
