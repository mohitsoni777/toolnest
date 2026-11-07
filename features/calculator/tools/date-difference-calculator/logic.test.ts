import { test } from "node:test";
import assert from "node:assert/strict";
import { dateDifference } from "./logic";
import { describeSpan, parseDateInput } from "@/features/calculator/_shared/calculator-p0-1/dates";

const d = (iso: string): Date => {
  const date = parseDateInput(iso);
  if (!date) throw new Error(`bad date ${iso}`);
  return date;
};
const diff = (a: string, b: string, includeEnd = false) => dateDifference(d(a), d(b), includeEnd);

test("days between two dates, with leap years", () => {
  assert.equal(diff("2024-01-01", "2024-12-31").totalDays, 365); // 2024 has 366 days; the last day is 365 days after the first
  assert.equal(diff("2023-01-01", "2024-01-01").totalDays, 365);
  assert.equal(diff("2024-01-01", "2025-01-01").totalDays, 366);
  assert.equal(diff("2000-01-01", "2024-01-01").totalDays, 8766); // 24 * 365 + 6 leap days
  assert.equal(diff("2024-02-28", "2024-03-01").totalDays, 2); // across 29 February
  assert.equal(diff("2023-02-28", "2023-03-01").totalDays, 1);
  assert.equal(diff("2024-05-05", "2024-05-05").totalDays, 0);
});

test("including the end date adds one day", () => {
  assert.equal(diff("2024-03-01", "2024-03-10").totalDays, 9);
  assert.equal(diff("2024-03-01", "2024-03-10", true).totalDays, 10);
  assert.equal(diff("2024-03-01", "2024-03-01", true).totalDays, 1);
  assert.equal(describeSpan(diff("2024-03-01", "2024-03-10", true).span), "10 days");
});

test("years, months and days", () => {
  assert.equal(describeSpan(diff("2024-01-01", "2024-12-31").span), "11 months, 30 days"); // 1 Jan + 11 months = 1 Dec, + 30 days
  assert.equal(describeSpan(diff("2024-01-01", "2024-12-31", true).span), "1 year"); // counting the last day completes the year
  assert.equal(describeSpan(diff("2020-02-15", "2024-05-20").span), "4 years, 3 months, 5 days");
  assert.equal(describeSpan(diff("2023-01-31", "2023-03-01").span), "1 month, 1 day"); // 31 Jan + 1 month = 28 Feb
  assert.equal(describeSpan(diff("2024-06-10", "2024-06-10").span), "0 days");
});

test("weeks and smaller units", () => {
  const w = diff("2024-01-01", "2024-01-23"); // 22 days
  assert.equal(w.weeks, 3);
  assert.equal(w.extraDays, 1);
  const t = diff("2024-01-01", "2024-01-11"); // 10 days
  assert.equal(t.hours, 240);
  assert.equal(t.minutes, 14400);
  assert.equal(t.seconds, 864000);
  assert.equal(diff("2000-01-01", "2024-01-01").decimalYears, 24); // 8766 / 365.25
});

test("business days exclude Saturdays and Sundays", () => {
  // January 2024 starts on a Monday and has 23 weekdays (Mon-Fri) and 8 weekend days.
  const exclusive = diff("2024-01-01", "2024-01-31"); // 1 Jan to 30 Jan
  assert.equal(exclusive.businessDays, 22);
  assert.equal(exclusive.weekendDays, 8);
  const inclusive = diff("2024-01-01", "2024-01-31", true); // 1 Jan to 31 Jan
  assert.equal(inclusive.businessDays, 23);
  assert.equal(inclusive.weekendDays, 8);
  assert.equal(diff("2024-01-01", "2024-01-05").businessDays, 4); // Mon to Thu
  assert.equal(diff("2024-01-01", "2024-01-05", true).businessDays, 5); // Mon to Fri
  assert.equal(diff("2024-01-06", "2024-01-07", true).businessDays, 0); // Saturday and Sunday
  assert.equal(diff("2024-01-05", "2024-01-08").businessDays, 1); // Friday only
});

test("dates in reverse order are swapped", () => {
  const r = diff("2024-03-10", "2024-03-01");
  assert.equal(r.swapped, true);
  assert.equal(r.totalDays, 9);
  assert.equal(r.from.getDate(), 1);
  assert.equal(diff("2024-03-01", "2024-03-10").swapped, false);
});

test("steps spell out the counting", () => {
  const r = diff("2024-01-01", "2024-12-31");
  assert.match(r.steps[0], /Monday, January 1, 2024 to Tuesday, December 31, 2024/);
  assert.match(r.steps[1], /365 days/);
  assert.match(r.steps[2], /0 full years, 11 full months \(to December 1, 2024\) and 30 days/);
  assert.match(r.steps[3], /52 weeks and 1 day/);
  // 365 days = 52 whole weeks (260 weekdays, 104 weekend days) + Monday 30 December (1 weekday) = 261 weekdays
  assert.match(r.steps[4], /Business days \(Monday to Friday\): 261, with 104 weekend days/);
});
