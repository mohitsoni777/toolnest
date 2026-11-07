/** Difference between two calendar dates. Pure functions, no React. */
import { addDays, differenceInCalendarDays } from "date-fns";
import { anniversary, calendarSpan, countWeekdays, fullDate, longDate, plural, type Span } from "@/features/calculator/_shared/calculator-p0-1/dates";

export interface DateDifference {
  /** The earlier and later of the two dates. */
  from: Date;
  to: Date;
  /** True when the dates were entered in reverse order and have been put in order. */
  swapped: boolean;
  includeEnd: boolean;
  /** Calendar days from `from` to `to`, plus one when the end date is included. */
  totalDays: number;
  /** Years, months and days (the end date counted as a whole day when included). */
  span: Span;
  weeks: number;
  extraDays: number;
  /** Monday to Friday days in the range. */
  businessDays: number;
  weekendDays: number;
  hours: number;
  minutes: number;
  seconds: number;
  /** Total days divided by 365.25. */
  decimalYears: number;
  steps: string[];
}

const DAYS_PER_YEAR = 365.25;

/**
 * The difference between two dates. The start date is counted; the end date is counted only when `includeEnd`
 * is true. Dates in reverse order are swapped, so the answer is always a positive span.
 */
export function dateDifference(a: Date, b: Date, includeEnd = false): DateDifference {
  const swapped = differenceInCalendarDays(b, a) < 0;
  const from = swapped ? b : a;
  const to = swapped ? a : b;
  const end = includeEnd ? addDays(to, 1) : to;
  const span = calendarSpan(from, end);
  const totalDays = span.totalDays;
  const businessDays = countWeekdays(from, end);
  const steps = [
    `${fullDate(from)} to ${fullDate(to)}${includeEnd ? ", counting the end date as a full day" : ""}.`,
    `Calendar days: ${plural(totalDays, "day")}.`,
    `Years, months, days: ${plural(span.years, "full year")}${span.years ? ` (to ${longDate(anniversary(from, span.years * 12))})` : ""}, ${plural(span.months, "full month")}${span.months ? ` (to ${longDate(anniversary(from, span.totalMonths))})` : ""} and ${plural(span.days, "day")}.`,
    `Weeks: ${plural(Math.floor(totalDays / 7), "week")} and ${plural(totalDays % 7, "day")}.`,
    `Business days (Monday to Friday): ${businessDays}, with ${totalDays - businessDays} weekend ${totalDays - businessDays === 1 ? "day" : "days"}.`,
  ];
  return {
    from,
    to,
    swapped,
    includeEnd,
    totalDays,
    span,
    weeks: Math.floor(totalDays / 7),
    extraDays: totalDays % 7,
    businessDays,
    weekendDays: totalDays - businessDays,
    hours: totalDays * 24,
    minutes: totalDays * 24 * 60,
    seconds: totalDays * 24 * 60 * 60,
    decimalYears: totalDays / DAYS_PER_YEAR,
    steps,
  };
}
