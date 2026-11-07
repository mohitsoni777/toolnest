/** Age calculation on top of the shared calendar helpers. Pure functions, no React. */
import { addDays, differenceInCalendarDays } from "date-fns";
import {
  anniversary,
  birthdayInYear,
  calendarSpan,
  longDate,
  nextBirthday,
  plural,
  weekdayName,
  type LeapRule,
  type Span,
} from "@/features/calculator/_shared/calculator-p0-1/dates";

export interface UpcomingBirthday {
  /** The age being reached. */
  age: number;
  date: Date;
  daysAway: number;
}

export interface AgeResult {
  span: Span;
  /** Whole weeks lived, and the days left over. */
  weeks: number;
  extraDays: number;
  birthWeekday: string;
  next: Date;
  daysToNext: number;
  /** The age reached on the next birthday. */
  turning: number;
  upcoming: UpcomingBirthday[];
  /** The day that is exactly 10,000 days after birth. */
  day10000: Date;
  steps: string[];
}

/** "29 years, 0 months, 5 days": all three parts, so the answer always reads the same way. */
export function formatAge(span: Pick<Span, "years" | "months" | "days">): string {
  return `${plural(span.years, "year")}, ${plural(span.months, "month")}, ${plural(span.days, "day")}`;
}

/** Age of someone born on `birth`, measured on `asOf`. Throws when `asOf` is before `birth`. */
export function computeAge(birth: Date, asOf: Date, leapRule: LeapRule = "feb28"): AgeResult {
  if (differenceInCalendarDays(asOf, birth) < 0) throw new Error("The date you are measuring the age on is before the date of birth. Check both dates.");
  const span = calendarSpan(birth, asOf, leapRule);
  const next = nextBirthday(birth, asOf, leapRule);
  const upcoming: UpcomingBirthday[] = [];
  for (let i = 0; i < 5; i++) {
    const date = birthdayInYear(birth, next.getFullYear() + i, leapRule);
    upcoming.push({ age: date.getFullYear() - birth.getFullYear(), date, daysAway: differenceInCalendarDays(date, asOf) });
  }
  const yearsAnchor = anniversary(birth, span.years * 12, leapRule);
  const monthsAnchor = anniversary(birth, span.totalMonths, leapRule);
  const steps = [
    `From ${longDate(birth)} to ${longDate(asOf)} is ${plural(span.totalDays, "day")}.`,
    `Full years: ${span.years}${span.years ? ` (the last birthday was ${longDate(yearsAnchor)})` : ""}.`,
    `Full months after that: ${span.months}${span.months ? ` (up to ${longDate(monthsAnchor)})` : ""}.`,
    `Days left over: ${span.days}.`,
  ];
  return {
    span,
    weeks: Math.floor(span.totalDays / 7),
    extraDays: span.totalDays % 7,
    birthWeekday: weekdayName(birth),
    next,
    daysToNext: differenceInCalendarDays(next, asOf),
    turning: next.getFullYear() - birth.getFullYear(),
    upcoming,
    day10000: addDays(birth, 10000),
    steps,
  };
}
