/**
 * Calendar helpers on ISO dates ("yyyy-mm-dd"). Everything is computed in UTC so results are
 * identical on the server and in any browser time zone. Nothing here reads the current date.
 */

export const MONTHS_SHORT = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
export const MONTHS_LONG = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

const DAY_MS = 86_400_000;

/** Epoch milliseconds (UTC midnight) for a valid "yyyy-mm-dd", otherwise null. */
export function parseISO(s: string | null | undefined): number | null {
  if (typeof s !== "string") return null;
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s.trim());
  if (!m) return null;
  const y = Number(m[1]);
  const mo = Number(m[2]);
  const d = Number(m[3]);
  const ms = Date.UTC(y, mo - 1, d);
  const back = new Date(ms);
  if (back.getUTCFullYear() !== y || back.getUTCMonth() !== mo - 1 || back.getUTCDate() !== d) return null;
  return ms;
}

export function toISO(ms: number): string {
  const d = new Date(ms);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${String(d.getUTCFullYear()).padStart(4, "0")}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
}

export function isoFromParts(year: number, month: number, day: number): string {
  return toISO(Date.UTC(year, month - 1, day));
}

/** Adds whole days to an ISO date. Returns null when the input is not a valid date. */
export function addDays(iso: string, days: number): string | null {
  const ms = parseISO(iso);
  if (ms === null || !Number.isFinite(days)) return null;
  return toISO(ms + Math.round(days) * DAY_MS);
}

/** Whole days from a to b (positive when b is later). */
export function diffDays(aIso: string, bIso: string): number | null {
  const a = parseISO(aIso);
  const b = parseISO(bIso);
  if (a === null || b === null) return null;
  return Math.round((b - a) / DAY_MS);
}

/** "2026-10-05" -> "5 Oct 2026". */
export function formatDate(iso: string): string {
  const ms = parseISO(iso);
  if (ms === null) return "";
  const d = new Date(ms);
  return `${d.getUTCDate()} ${MONTHS_SHORT[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
}

/** "2026-10-05" -> "5 Oct". */
export function formatDayMonth(iso: string): string {
  const ms = parseISO(iso);
  if (ms === null) return "";
  const d = new Date(ms);
  return `${d.getUTCDate()} ${MONTHS_SHORT[d.getUTCMonth()]}`;
}

export function monthOf(iso: string): number | null {
  const ms = parseISO(iso);
  return ms === null ? null : new Date(ms).getUTCMonth() + 1;
}

export function yearOf(iso: string): number | null {
  const ms = parseISO(iso);
  return ms === null ? null : new Date(ms).getUTCFullYear();
}

export function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

/** Day of the year, 1-366. */
export function dayOfYear(iso: string): number | null {
  const ms = parseISO(iso);
  if (ms === null) return null;
  const d = new Date(ms);
  return Math.round((ms - Date.UTC(d.getUTCFullYear(), 0, 1)) / DAY_MS) + 1;
}

const CUMULATIVE_DAYS = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334];

/** Day number in a non-leap reference year (1-365) for a month and day; used for seasonal windows. */
export function ordinalInYear(month: number, day: number): number {
  return CUMULATIVE_DAYS[Math.max(1, Math.min(12, month)) - 1] + day;
}

/** Is (month, day) inside a window that may wrap over the new year? Bounds are inclusive. */
export function inMonthDayWindow(month: number, day: number, from: [number, number], to: [number, number]): boolean {
  const d = ordinalInYear(month, day);
  const a = ordinalInYear(from[0], from[1]);
  const b = ordinalInYear(to[0], to[1]);
  return a <= b ? d >= a && d <= b : d >= a || d <= b;
}

/** "Oct 25" style label for a [month, day] pair. */
export function monthDayLabel(md: [number, number]): string {
  return `${MONTHS_SHORT[md[0] - 1]} ${md[1]}`;
}

/** Compact stamp for calendar files: "20261005". */
export function icsDate(iso: string): string {
  return iso.replace(/-/g, "");
}
