import { test } from "node:test";
import assert from "node:assert/strict";
import { addDays, dayOfYear, diffDays, formatDate, inMonthDayWindow, isoFromParts, monthOf, ordinalInYear, parseISO, toISO } from "./dates";

test("parses only real calendar dates", () => {
  assert.notEqual(parseISO("2026-10-05"), null);
  assert.equal(parseISO("2026-02-30"), null);
  assert.equal(parseISO("2026-13-01"), null);
  assert.equal(parseISO("05/10/2026"), null);
  assert.equal(parseISO(""), null);
  assert.equal(parseISO(undefined), null);
});

test("adds and subtracts days across month and year ends and leap days", () => {
  assert.equal(addDays("2026-10-05", 30), "2026-11-04");
  assert.equal(addDays("2026-12-31", 1), "2027-01-01");
  assert.equal(addDays("2028-02-28", 1), "2028-02-29");
  assert.equal(addDays("2027-02-28", 1), "2027-03-01");
  assert.equal(addDays("2026-03-01", -1), "2026-02-28");
  assert.equal(addDays("not a date", 5), null);
  assert.equal(diffDays("2026-01-01", "2026-12-31"), 364);
  assert.equal(diffDays("2026-10-05", "2026-10-01"), -4);
});

test("formats and round-trips", () => {
  assert.equal(formatDate("2026-10-05"), "5 Oct 2026");
  assert.equal(toISO(parseISO("2026-01-09") as number), "2026-01-09");
  assert.equal(isoFromParts(2026, 11, 3), "2026-11-03");
  assert.equal(monthOf("2026-07-19"), 7);
  assert.equal(dayOfYear("2026-01-01"), 1);
  assert.equal(dayOfYear("2026-12-31"), 365);
  assert.equal(dayOfYear("2028-12-31"), 366);
});

test("month-day windows work across the new year", () => {
  assert.equal(ordinalInYear(1, 1), 1);
  assert.equal(ordinalInYear(12, 31), 365);
  // wheat sowing, Oct 25 to Dec 15
  assert.equal(inMonthDayWindow(11, 10, [10, 25], [12, 15]), true);
  assert.equal(inMonthDayWindow(10, 24, [10, 25], [12, 15]), false);
  assert.equal(inMonthDayWindow(12, 16, [10, 25], [12, 15]), false);
  // spring-summer tomato nursery, Nov 15 to Jan 15
  assert.equal(inMonthDayWindow(12, 20, [11, 15], [1, 15]), true);
  assert.equal(inMonthDayWindow(1, 10, [11, 15], [1, 15]), true);
  assert.equal(inMonthDayWindow(2, 1, [11, 15], [1, 15]), false);
});
