import { test } from "node:test";
import assert from "node:assert/strict";
import { simpleSchedule, solvePrincipal, solveRatePct, solveYears, timeSummary } from "./logic";
import { simpleInterest, toYears } from "../../_shared/finance-p0-1/math";

const close = (a: number, b: number, tol = 1e-9) => assert.ok(Math.abs(a - b) <= tol, `${a} vs ${b}`);

test("simple interest is P × r × t", () => {
  // $10,000 at 6% for 3 years -> $1,800
  assert.equal(simpleInterest(10_000, 6, 3), 1800);
  // ₹50,000 at 1.5% per month for 8 months = 18% a year for 8/12 years -> ₹6,000
  close(simpleInterest(50_000, 18, toYears(8, "months")), 6000);
  // $2,000 at 5% for 90 days
  close(simpleInterest(2000, 5, toYears(90, "days")), 24.657534, 1e-6);
});

test("each value can be solved from the other three", () => {
  close(solvePrincipal(1800, 6, 3), 10_000);
  close(solveRatePct(1800, 10_000, 3), 6);
  close(solveYears(1800, 10_000, 6), 3);
});

test("schedule uses months up to two years and ends exactly at the period", () => {
  const rows = simpleSchedule(12_000, 10, 0.5);
  assert.equal(rows.length, 6);
  assert.equal(rows[0].label, "Month 1");
  close(rows[0].interest, 100);
  close(rows[5].totalInterest, 600);
  close(rows[5].balance, 12_600);
});

test("schedule uses years after two years and flags a partial last year", () => {
  const rows = simpleSchedule(10_000, 6, 3.5);
  assert.equal(rows.length, 4);
  assert.equal(rows[0].label, "Year 1");
  assert.equal(rows[3].label, "Year 4 (partial)");
  close(rows[0].interest, 600);
  close(rows[3].interest, 300);
  close(rows[3].totalInterest, 2100);
});

test("schedule interest adds up to the total", () => {
  const rows = simpleSchedule(7500, 4.2, 5);
  close(rows.reduce((s, r) => s + r.interest, 0), simpleInterest(7500, 4.2, 5), 1e-6);
  assert.deepEqual(simpleSchedule(100, 5, 0), []);
});

test("time summary mixes words and decimals", () => {
  assert.equal(timeSummary(3), "3 years");
  assert.equal(timeSummary(1.5), "18 months (1.5 years)");
  assert.equal(timeSummary(1), "1 year");
  assert.equal(timeSummary(0.5), "6 months (0.5 years)");
});
