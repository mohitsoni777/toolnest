import { test } from "node:test";
import assert from "node:assert/strict";
import { addMonths, formatQuantity, monthYear, shortDate, yearsMonths } from "./format";
import { scheduleTable, payoffLabel } from "./schedule";
import { simulateLoan } from "./loan";

test("yearsMonths", () => {
  assert.equal(yearsMonths(360), "30 years");
  assert.equal(yearsMonths(12), "1 year");
  assert.equal(yearsMonths(75), "6 years 3 months");
  assert.equal(yearsMonths(7), "7 months");
  assert.equal(yearsMonths(1), "1 month");
  assert.equal(yearsMonths(0), "0 months");
});

test("addMonths clamps the day and rolls the year", () => {
  assert.equal(addMonths("2026-01-31", 1), "2026-02-28");
  assert.equal(addMonths("2024-01-31", 1), "2024-02-29");
  assert.equal(addMonths("2026-11-15", 3), "2027-02-15");
  assert.equal(addMonths("2026-03-10", 359), "2056-02-10");
  assert.equal(addMonths("2026-03-10", -3), "2025-12-10");
  assert.equal(addMonths("", 1), "");
  assert.equal(addMonths("not a date", 1), "");
});

test("month labels", () => {
  assert.equal(monthYear("2046-03-15"), "Mar 2046");
  assert.equal(shortDate("2046-03-05"), "5 Mar 2046");
  assert.equal(monthYear("garbage"), "");
});

test("formatQuantity keeps tiny and large numbers readable", () => {
  assert.equal(formatQuantity(0), "0");
  assert.equal(formatQuantity(43560), "43,560");
  assert.equal(formatQuantity(0.0000229568), "0.0000229568");
  assert.equal(formatQuantity(1234.56789123), "1,234.5679");
  assert.equal(formatQuantity(Number.NaN), "—");
});

test("scheduleTable builds yearly and monthly rows", () => {
  const { rows } = simulateLoan({ principal: 12_000, annualRatePct: 12, months: 18 });
  const fmt = (n: number) => n.toFixed(0);
  const yearly = scheduleTable({ rows, monthly: false, fmt });
  assert.deepEqual(yearly.columns, ["Year", "Total paid", "Principal", "Interest", "Balance"]);
  assert.equal(yearly.rows.length, 2);
  assert.equal(yearly.rows[1][yearly.columns.length - 1], "0");

  const monthly = scheduleTable({ rows, monthly: true, fmt, startISO: "2026-01-15" });
  assert.deepEqual(monthly.columns, ["Month", "Date", "Installment", "Principal", "Interest", "Balance"]);
  assert.equal(monthly.rows.length, 18);
  assert.equal(monthly.rows[0][1], "Jan 2026");
  assert.equal(monthly.rows[17][1], "Jun 2027");
});

test("scheduleTable adds a prepayment column only when prepaying", () => {
  const { rows } = simulateLoan({ principal: 12_000, annualRatePct: 12, months: 18, extraMonthly: 100 });
  const t = scheduleTable({ rows, monthly: false, fmt: (n) => n.toFixed(0) });
  assert.ok(t.columns.includes("Prepayment"));
  for (const r of t.rows) assert.equal(r.length, t.columns.length);
});

test("payoffLabel", () => {
  assert.equal(payoffLabel("2026-03-10", 360), "Feb 2056");
  assert.equal(payoffLabel(undefined, 360), "");
  assert.equal(payoffLabel("2026-03-10", 0), "");
});
