/** Small calendar-date helpers working on "yyyy-mm-dd" strings, in UTC so results never depend on the visitor's time zone. */

const ISO = /^(\d{4})-(\d{2})-(\d{2})$/;

export function isIsoDate(s: string): boolean {
  const m = ISO.exec(s);
  if (!m) return false;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const date = new Date(Date.UTC(y, mo - 1, d));
  return date.getUTCFullYear() === y && date.getUTCMonth() === mo - 1 && date.getUTCDate() === d;
}

/** Adds whole days to an ISO date and returns an ISO date. */
export function addDays(iso: string, days: number): string {
  const m = ISO.exec(iso);
  if (!m) return iso;
  const date = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]) + Math.round(days)));
  return date.toISOString().slice(0, 10);
}

/** Whole days from `a` to `b` (b - a). */
export function daysBetween(a: string, b: string): number {
  const ma = ISO.exec(a);
  const mb = ISO.exec(b);
  if (!ma || !mb) return 0;
  const ta = Date.UTC(Number(ma[1]), Number(ma[2]) - 1, Number(ma[3]));
  const tb = Date.UTC(Number(mb[1]), Number(mb[2]) - 1, Number(mb[3]));
  return Math.round((tb - ta) / 86_400_000);
}

/** "Mar 3, 2027". Returns the input unchanged when it is not a valid date. */
export function formatDate(iso: string): string {
  if (!isIsoDate(iso)) return iso;
  const m = ISO.exec(iso) as RegExpExecArray;
  return new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]))).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
}

/** "Mon, Mar 3". */
export function formatDayShort(iso: string): string {
  if (!isIsoDate(iso)) return iso;
  const m = ISO.exec(iso) as RegExpExecArray;
  return new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]))).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", timeZone: "UTC" });
}

/** Monday of the week containing the date, as an ISO date. */
export function startOfWeek(iso: string): string {
  const m = ISO.exec(iso);
  if (!m) return iso;
  const dow = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]))).getUTCDay();
  return addDays(iso, -((dow + 6) % 7));
}
