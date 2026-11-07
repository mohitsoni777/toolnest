import { test } from "node:test";
import assert from "node:assert/strict";
import { computeAge, formatAge } from "./logic";
import { longDate, parseDateInput, toIso } from "@/features/calculator/_shared/calculator-p0-1/dates";

const d = (iso: string): Date => {
  const date = parseDateInput(iso);
  if (!date) throw new Error(`bad date ${iso}`);
  return date;
};

test("age in years, months and days", () => {
  // 15 Jun 1995 -> 15 Jun 2024 is 29 years; + 8 months = 15 Feb 2025; + 23 days = 10 Mar 2025
  const a = computeAge(d("1995-06-15"), d("2025-03-10"));
  assert.deepEqual([a.span.years, a.span.months, a.span.days], [29, 8, 23]);
  assert.equal(formatAge(a.span), "29 years, 8 months, 23 days");
  assert.equal(a.span.totalMonths, 356); // 29 * 12 + 8
});

test("birthday today means zero extra months and days", () => {
  const a = computeAge(d("1990-06-15"), d("2025-06-15"));
  assert.equal(formatAge(a.span), "35 years, 0 months, 0 days");
  assert.equal(a.daysToNext, 0);
  assert.equal(a.turning, 35);
  assert.equal(toIso(a.next), "2025-06-15");
});

test("total months, weeks and days", () => {
  // 1 Jan 2000 to 1 Jan 2024: 24 * 365 + 6 leap days = 8766 days = 1252 weeks and 2 days = 288 months
  const a = computeAge(d("2000-01-01"), d("2024-01-01"));
  assert.equal(a.span.totalDays, 8766);
  assert.equal(a.weeks, 1252);
  assert.equal(a.extraDays, 2);
  assert.equal(a.span.totalMonths, 288);
});

test("born on a day of the week", () => {
  assert.equal(computeAge(d("2000-01-01"), d("2000-01-02")).birthWeekday, "Saturday");
  assert.equal(computeAge(d("1969-07-20"), d("2000-01-01")).birthWeekday, "Sunday");
});

test("next birthday and the ones after it", () => {
  const a = computeAge(d("1990-06-15"), d("2025-06-14"));
  assert.equal(a.daysToNext, 1);
  assert.equal(a.turning, 35);
  assert.deepEqual(a.upcoming.map((u) => toIso(u.date)), ["2025-06-15", "2026-06-15", "2027-06-15", "2028-06-15", "2029-06-15"]);
  assert.deepEqual(a.upcoming.map((u) => u.age), [35, 36, 37, 38, 39]);
  // 2025-06-14 to 2025-06-15 is 1 day; each later year adds 365 days, or 366 across a 29 February (the 2028 step)
  assert.deepEqual(a.upcoming.map((u) => u.daysAway), [1, 366, 731, 1097, 1462]);
});

test("a birthday later in the year than today, and one already passed", () => {
  const before = computeAge(d("1990-12-25"), d("2025-03-01"));
  assert.equal(toIso(before.next), "2025-12-25");
  assert.equal(before.turning, 35);
  const after = computeAge(d("1990-01-05"), d("2025-03-01"));
  assert.equal(toIso(after.next), "2026-01-05");
  assert.equal(after.turning, 36);
});

test("a 29 February birthday follows the chosen rule", () => {
  const feb = computeAge(d("2000-02-29"), d("2023-02-28"), "feb28");
  assert.equal(formatAge(feb.span), "23 years, 0 months, 0 days");
  assert.equal(feb.daysToNext, 0);
  const mar = computeAge(d("2000-02-29"), d("2023-02-28"), "mar1");
  assert.equal(formatAge(mar.span), "22 years, 11 months, 30 days");
  assert.equal(toIso(mar.next), "2023-03-01");
  assert.equal(mar.daysToNext, 1);
  // In a leap year the birthday is the real 29th for both rules.
  assert.equal(toIso(computeAge(d("2000-02-29"), d("2023-03-02"), "feb28").next), "2024-02-29");
  assert.equal(toIso(computeAge(d("2000-02-29"), d("2023-03-02"), "mar1").next), "2024-02-29");
});

test("the 10,000th day", () => {
  // 1 Jan 2000 + 10,000 days = 19 May 2027 (27 years of 365 days plus 7 leap days = 9862 days to 1 Jan 2027; + 138 days)
  assert.equal(toIso(computeAge(d("2000-01-01"), d("2000-01-02")).day10000), "2027-05-19");
});

test("steps explain the counting", () => {
  const a = computeAge(d("1995-06-15"), d("2025-03-10"));
  assert.match(a.steps[0], /June 15, 1995 to March 10, 2025 is 10,861 days/);
  assert.match(a.steps[1], /Full years: 29 \(the last birthday was June 15, 2024\)/);
  assert.match(a.steps[2], /Full months after that: 8 \(up to February 15, 2025\)/);
  assert.match(a.steps[3], /Days left over: 23/);
  assert.equal(longDate(a.upcoming[0].date), "June 15, 2025");
});

test("a date before birth is an error", () => {
  assert.throws(() => computeAge(d("2025-01-02"), d("2025-01-01")), /before the date of birth/);
});

test("newborns and same-day measurements", () => {
  const a = computeAge(d("2025-01-01"), d("2025-01-01"));
  assert.equal(formatAge(a.span), "0 years, 0 months, 0 days");
  assert.equal(a.weeks, 0);
  assert.equal(formatAge(computeAge(d("2025-01-01"), d("2025-01-02")).span), "0 years, 0 months, 1 day");
});
