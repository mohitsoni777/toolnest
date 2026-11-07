import { test } from "node:test";
import assert from "node:assert/strict";
import { addDays, differenceInCalendarDays, getDay } from "date-fns";
import {
  anniversary,
  birthdayInYear,
  calendarSpan,
  countWeekdays,
  describeSpan,
  fullDate,
  isLeapYear,
  longDate,
  nextBirthday,
  parseDateInput,
  toIso,
  weekdayName,
  type LeapRule,
} from "./dates";

const d = (iso: string): Date => {
  const date = parseDateInput(iso);
  if (!date) throw new Error(`bad test date ${iso}`);
  return date;
};
const span = (from: string, to: string, rule: LeapRule = "feb28") => {
  const s = calendarSpan(d(from), d(to), rule);
  return `${s.years}y ${s.months}m ${s.days}d`;
};

test("only real calendar dates are accepted", () => {
  assert.equal(toIso(d("2024-02-29")), "2024-02-29");
  assert.equal(parseDateInput("2023-02-29"), null); // 2023 is not a leap year
  assert.equal(parseDateInput("2023-04-31"), null);
  assert.equal(parseDateInput("2023-13-01"), null);
  assert.equal(parseDateInput("2023-00-10"), null);
  assert.equal(parseDateInput("2023-1-5"), null);
  assert.equal(parseDateInput("not a date"), null);
  assert.equal(parseDateInput(""), null);
  assert.equal(d("0099-01-01").getFullYear(), 99); // not 1999
  assert.equal(toIso(d("0099-01-01")), "0099-01-01");
});

test("leap years follow the Gregorian rule", () => {
  // Divisible by 4, except centuries, except centuries divisible by 400.
  for (const [y, leap] of [[2000, true], [1900, false], [2024, true], [2023, false], [2100, false], [2400, true]] as const) {
    assert.equal(isLeapYear(y), leap, String(y));
  }
});

test("known weekdays", () => {
  assert.equal(weekdayName(d("2000-01-01")), "Saturday");
  assert.equal(weekdayName(d("1969-07-20")), "Sunday"); // Apollo 11 landing
  assert.equal(weekdayName(d("2024-02-29")), "Thursday");
  assert.equal(longDate(d("2024-03-05")), "March 5, 2024");
  assert.equal(fullDate(d("2000-01-01")), "Saturday, January 1, 2000");
});

test("years, months and days between two dates (worked by hand)", () => {
  assert.equal(span("2000-01-01", "2024-03-15"), "24y 2m 14d");
  assert.equal(span("1995-06-15", "2025-03-10"), "29y 8m 23d"); // 15 Jun 2024 + 8 months = 15 Feb 2025, + 23 days
  assert.equal(span("2020-05-10", "2020-05-10"), "0y 0m 0d");
  assert.equal(span("2020-05-10", "2020-05-11"), "0y 0m 1d");
  assert.equal(span("2020-05-31", "2020-06-30"), "0y 1m 0d"); // 31 May + 1 month clamps to 30 June
  assert.equal(span("2020-05-10", "2020-06-09"), "0y 0m 30d");
  assert.equal(span("2021-01-01", "2022-01-01"), "1y 0m 0d");
});

test("month-end dates are clamped, not skipped", () => {
  // 31 Jan + 1 month is the last day of February.
  assert.equal(span("2023-01-31", "2023-02-28"), "0y 1m 0d");
  assert.equal(span("2023-01-31", "2023-03-01"), "0y 1m 1d");
  assert.equal(span("2024-01-31", "2024-02-29"), "0y 1m 0d"); // leap year
  assert.equal(span("2024-01-31", "2024-03-01"), "0y 1m 1d");
  assert.equal(span("2023-03-31", "2023-04-30"), "0y 1m 0d");
  assert.equal(span("2023-01-30", "2023-02-28"), "0y 1m 0d");
});

test("29 February births count 28 February or 1 March in non-leap years", () => {
  assert.equal(span("2000-02-29", "2001-02-28", "feb28"), "1y 0m 0d");
  assert.equal(span("2000-02-29", "2001-02-28", "mar1"), "0y 11m 30d"); // 29 Jan 2001 + 30 days
  assert.equal(span("2000-02-29", "2001-03-01", "mar1"), "1y 0m 0d");
  assert.equal(span("2000-02-29", "2004-02-29", "feb28"), "4y 0m 0d");
  assert.equal(span("2000-02-29", "2004-02-29", "mar1"), "4y 0m 0d");
  assert.equal(span("2000-02-29", "2023-02-28", "feb28"), "23y 0m 0d");
  assert.equal(span("2000-02-29", "2023-02-28", "mar1"), "22y 11m 30d");
  assert.equal(span("2000-02-29", "2024-02-28", "feb28"), "23y 11m 30d"); // 2024 is a leap year: the birthday is the 29th
  assert.equal(span("2000-02-29", "2024-02-28", "mar1"), "23y 11m 30d");
  assert.equal(toIso(anniversary(d("2000-02-29"), 12, "feb28")), "2001-02-28");
  assert.equal(toIso(anniversary(d("2000-02-29"), 12, "mar1")), "2001-03-01");
  assert.equal(toIso(anniversary(d("2000-02-29"), 48, "mar1")), "2004-02-29");
});

test("total days across leap years", () => {
  // 2000 to 2024 contains six leap days (2000, 2004, 2008, 2012, 2016, 2020): 24 * 365 + 6 = 8766
  const s = calendarSpan(d("2000-01-01"), d("2024-01-01"));
  assert.equal(s.totalDays, 8766);
  assert.equal(Math.floor(s.totalDays / 7), 1252);
  assert.equal(s.totalDays % 7, 2);
  assert.equal(s.totalMonths, 288);
  assert.equal(calendarSpan(d("2024-02-28"), d("2024-03-01")).totalDays, 2); // 28 Feb -> 29 Feb -> 1 Mar
  assert.equal(calendarSpan(d("2023-02-28"), d("2023-03-01")).totalDays, 1);
});

test("a span can't run backwards", () => {
  assert.throws(() => calendarSpan(d("2024-01-02"), d("2024-01-01")), /can't be before/);
});

/** Small deterministic generator so the invariant tests are repeatable. */
function lcg(seed: number): () => number {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

test("the span always rebuilds the end date from the start date", () => {
  const rand = lcg(12345);
  const base = d("1900-01-01");
  for (let i = 0; i < 4000; i++) {
    const from = addDays(base, Math.floor(rand() * 73000)); // 1900 to 2099
    const to = addDays(from, Math.floor(rand() * 40000));
    for (const rule of ["feb28", "mar1"] as const) {
      const s = calendarSpan(from, to, rule);
      const k = s.years * 12 + s.months;
      const anchor = anniversary(from, k, rule);
      // the anniversary is on or before the end date, the next one is after it, and the days fill the gap
      assert.ok(anchor.getTime() <= to.getTime(), `${toIso(from)} -> ${toIso(to)}`);
      assert.ok(anniversary(from, k + 1, rule).getTime() > to.getTime(), `${toIso(from)} -> ${toIso(to)}`);
      assert.equal(toIso(addDays(anchor, s.days)), toIso(to));
      assert.ok(s.days >= 0 && s.days <= 31 && s.months >= 0 && s.months < 12);
      assert.equal(s.totalDays, differenceInCalendarDays(to, from));
    }
  }
});

test("next birthday", () => {
  const b = d("1990-06-15");
  assert.equal(toIso(nextBirthday(b, d("2025-06-14"))), "2025-06-15");
  assert.equal(toIso(nextBirthday(b, d("2025-06-15"))), "2025-06-15"); // today counts
  assert.equal(toIso(nextBirthday(b, d("2025-06-16"))), "2026-06-15");
  assert.equal(toIso(nextBirthday(b, d("2025-12-31"))), "2026-06-15");
  const leap = d("2000-02-29");
  assert.equal(toIso(nextBirthday(leap, d("2025-01-01"), "feb28")), "2025-02-28");
  assert.equal(toIso(nextBirthday(leap, d("2025-01-01"), "mar1")), "2025-03-01");
  assert.equal(toIso(nextBirthday(leap, d("2027-03-02"), "feb28")), "2028-02-29");
  assert.equal(toIso(birthdayInYear(leap, 2023, "mar1")), "2023-03-01");
  assert.equal(toIso(birthdayInYear(leap, 2024, "mar1")), "2024-02-29");
});

test("weekday counting matches a day-by-day count", () => {
  // Monday 1 Jan 2024 to Monday 8 Jan 2024 (exclusive) has Mon-Fri = 5 weekdays; to Friday 5 Jan has 4.
  assert.equal(countWeekdays(d("2024-01-01"), d("2024-01-08")), 5);
  assert.equal(countWeekdays(d("2024-01-01"), d("2024-01-05")), 4);
  assert.equal(countWeekdays(d("2024-01-05"), d("2024-01-08")), 1); // Friday only; the weekend is skipped
  assert.equal(countWeekdays(d("2024-01-06"), d("2024-01-08")), 0); // Saturday and Sunday
  assert.equal(countWeekdays(d("2024-01-08"), d("2024-01-01")), 0); // reversed range
  const rand = lcg(777);
  const base = d("1990-01-01");
  for (let i = 0; i < 1500; i++) {
    const start = addDays(base, Math.floor(rand() * 20000));
    const end = addDays(start, Math.floor(rand() * 900));
    let brute = 0;
    for (let day = start; day.getTime() < end.getTime(); day = addDays(day, 1)) {
      const wd = getDay(day);
      if (wd !== 0 && wd !== 6) brute++;
    }
    assert.equal(countWeekdays(start, end), brute, `${toIso(start)} -> ${toIso(end)}`);
  }
});

test("describing a span in words", () => {
  assert.equal(describeSpan({ years: 2, months: 3, days: 1 }), "2 years, 3 months, 1 day");
  assert.equal(describeSpan({ years: 1, months: 0, days: 0 }), "1 year");
  assert.equal(describeSpan({ years: 0, months: 0, days: 0 }), "0 days");
  assert.equal(describeSpan({ years: 0, months: 5, days: 12 }), "5 months, 12 days");
});
