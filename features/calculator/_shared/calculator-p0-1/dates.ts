/**
 * Calendar helpers for the Age and Date Difference calculators, built on date-fns.
 *
 * All dates are "calendar days": local-midnight Date objects, so daylight saving changes never add or
 * remove a day. Month arithmetic clamps to the end of the month (January 31 + 1 month = 28 or February 29),
 * which is how date-fns `addMonths` works and how most people count months.
 */
import { addDays, addMonths, differenceInCalendarDays, differenceInCalendarMonths, format, getDay } from "date-fns";

export type LeapRule = "feb28" | "mar1";

const ISO_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

/** "yyyy-mm-dd" as a local-midnight Date, or null when the text is not a real calendar date. */
export function parseDateInput(text: string): Date | null {
  const m = ISO_RE.exec(text.trim());
  if (!m) return null;
  const y = Number(m[1]);
  const mo = Number(m[2]);
  const d = Number(m[3]);
  const date = new Date(2000, 0, 1);
  date.setFullYear(y, mo - 1, d); // setFullYear keeps years 0 to 99 from being read as 19xx
  date.setHours(0, 0, 0, 0);
  if (date.getFullYear() !== y || date.getMonth() !== mo - 1 || date.getDate() !== d) return null;
  return date;
}

/** Local date as yyyy-mm-dd. */
export function toIso(date: Date): string {
  const pad = (n: number, w = 2) => String(n).padStart(w, "0");
  return `${pad(date.getFullYear(), 4)}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

/** True for a February 29 date. */
export const isLeapDay = (date: Date): boolean => date.getMonth() === 1 && date.getDate() === 29;

const startOfCalendarDay = (y: number, monthIndex: number, d: number): Date => {
  const date = new Date(2000, 0, 1);
  date.setFullYear(y, monthIndex, d);
  date.setHours(0, 0, 0, 0);
  return date;
};

/**
 * The date `k` months after `from` (k = 12 is one year later). A February 29 start lands on February 28 in
 * non-leap years, or on March 1 when `leapRule` is "mar1".
 */
export function anniversary(from: Date, k: number, leapRule: LeapRule = "feb28"): Date {
  const result = addMonths(from, k);
  if (leapRule === "mar1" && isLeapDay(from) && k % 12 === 0 && result.getDate() === 28 && result.getMonth() === 1) {
    return startOfCalendarDay(result.getFullYear(), 2, 1);
  }
  return result;
}

export interface Span {
  years: number;
  months: number;
  days: number;
  /** Whole months in the span (years x 12 + months). */
  totalMonths: number;
  /** Calendar days between the two dates. */
  totalDays: number;
}

/**
 * The span from `from` to `to` (`to` must not be earlier) as whole years, whole months and leftover days.
 * Years and months are counted from the start date's anniversaries, then the remaining days.
 */
export function calendarSpan(from: Date, to: Date, leapRule: LeapRule = "feb28"): Span {
  const totalDays = differenceInCalendarDays(to, from);
  if (totalDays < 0) throw new Error("The end date can't be before the start date.");
  let k = differenceInCalendarMonths(to, from);
  while (k > 0 && anniversary(from, k, leapRule).getTime() > to.getTime()) k--;
  const days = differenceInCalendarDays(to, anniversary(from, k, leapRule));
  return { years: Math.floor(k / 12), months: k % 12, days, totalMonths: k, totalDays };
}

/** The birthday in `year`; a February 29 birth uses February 28 or March 1 in non-leap years. */
export function birthdayInYear(birth: Date, year: number, leapRule: LeapRule = "feb28"): Date {
  if (isLeapDay(birth) && !isLeapYear(year)) return leapRule === "mar1" ? startOfCalendarDay(year, 2, 1) : startOfCalendarDay(year, 1, 28);
  return startOfCalendarDay(year, birth.getMonth(), birth.getDate());
}

/** The first date on or after `onOrAfter` that falls on the birthday of `birth`. */
export function nextBirthday(birth: Date, onOrAfter: Date, leapRule: LeapRule = "feb28"): Date {
  const thisYear = birthdayInYear(birth, onOrAfter.getFullYear(), leapRule);
  return differenceInCalendarDays(thisYear, onOrAfter) >= 0 ? thisYear : birthdayInYear(birth, onOrAfter.getFullYear() + 1, leapRule);
}

/** Weekdays (Monday to Friday) in the half-open range [start, endExclusive). */
export function countWeekdays(start: Date, endExclusive: Date): number {
  const n = differenceInCalendarDays(endExclusive, start);
  if (n <= 0) return 0;
  const fullWeeks = Math.floor(n / 7);
  let count = fullWeeks * 5;
  const firstDay = getDay(addDays(start, fullWeeks * 7));
  for (let i = 0; i < n % 7; i++) {
    const weekday = (firstDay + i) % 7;
    if (weekday !== 0 && weekday !== 6) count++;
  }
  return count;
}

export const longDate = (date: Date): string => format(date, "MMMM d, yyyy");
export const weekdayName = (date: Date): string => format(date, "EEEE");
export const fullDate = (date: Date): string => `${weekdayName(date)}, ${longDate(date)}`;

const plural = (n: number, word: string): string => `${n.toLocaleString("en-US")} ${word}${n === 1 ? "" : "s"}`;

/** "2 years, 3 months, 1 day", leaving out zero parts but never returning an empty string. */
export function describeSpan(span: Pick<Span, "years" | "months" | "days">): string {
  const parts: string[] = [];
  if (span.years) parts.push(plural(span.years, "year"));
  if (span.months) parts.push(plural(span.months, "month"));
  if (span.days || parts.length === 0) parts.push(plural(span.days, "day"));
  return parts.join(", ");
}

export { plural };
