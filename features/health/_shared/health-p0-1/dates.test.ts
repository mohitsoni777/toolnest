import { test } from "node:test";
import assert from "node:assert/strict";
import { addDays, daysBetween, formatDate, formatDayShort, isIsoDate, startOfWeek } from "./dates";

test("valid and invalid ISO dates", () => {
  assert.equal(isIsoDate("2027-03-03"), true);
  assert.equal(isIsoDate("2027-02-30"), false);
  assert.equal(isIsoDate("03/03/2027"), false);
  assert.equal(isIsoDate(""), false);
});

test("adding days crosses months, years and leap days", () => {
  assert.equal(addDays("2026-10-05", 7), "2026-10-12");
  assert.equal(addDays("2026-12-30", 3), "2027-01-02");
  assert.equal(addDays("2028-02-28", 1), "2028-02-29");
  assert.equal(addDays("2026-10-05", -5), "2026-09-30");
  assert.equal(addDays("not a date", 3), "not a date");
});

test("days between", () => {
  assert.equal(daysBetween("2026-10-05", "2026-10-12"), 7);
  assert.equal(daysBetween("2026-10-12", "2026-10-05"), -7);
  assert.equal(daysBetween("2026-03-01", "2027-03-01"), 365);
});

test("formatting is stable across time zones", () => {
  assert.equal(formatDate("2027-03-03"), "Mar 3, 2027");
  assert.equal(formatDayShort("2026-10-05"), "Mon, Oct 5");
  assert.equal(formatDate("junk"), "junk");
});

test("the week starts on Monday", () => {
  assert.equal(startOfWeek("2026-10-05"), "2026-10-05"); // a Monday
  assert.equal(startOfWeek("2026-10-11"), "2026-10-05"); // the Sunday after
  assert.equal(startOfWeek("2026-10-08"), "2026-10-05");
});
