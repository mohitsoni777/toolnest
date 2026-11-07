import { test } from "node:test";
import assert from "node:assert/strict";
import {
  annuityFactor,
  annuityFactorStepUp,
  aprFromPayments,
  averageRatePct,
  deflate,
  describeMonths,
  describeYears,
  effectiveAnnualRatePct,
  emi,
  growthByYear,
  growthFactor,
  inflate,
  loanByYear,
  loanSchedule,
  monthLabel,
  monthlyRate,
  monthsToReach,
  monthsToRepay,
  parseIsoDate,
  realReturnPct,
  requiredMonthlyDeposit,
  requiredStartingDeposit,
  simpleInterest,
  simulateGrowth,
  toYears,
  yearsToDouble,
} from "./math";

const close = (a: number, b: number, tol = 0.01) => assert.ok(Math.abs(a - b) <= tol, `${a} is not within ${tol} of ${b}`);

test("simple interest is P × r × t", () => {
  assert.equal(simpleInterest(10_000, 6, 3), 1800);
  assert.equal(toYears(18, "months"), 1.5);
  close(toYears(73, "days"), 0.2, 1e-9);
  assert.equal(toYears(4, "years"), 4);
});

test("growth factors for each compounding frequency", () => {
  close(10_000 * growthFactor(7, 10, "annually"), 19_671.51);
  close(10_000 * growthFactor(7, 10, "monthly"), 20_096.61);
  close(10_000 * growthFactor(7, 10, "continuous"), 20_137.53);
  close(effectiveAnnualRatePct(12, "monthly"), 12.6825, 0.0001);
  close(effectiveAnnualRatePct(12, "annually"), 12, 1e-9);
});

test("monthly compounding gives exactly rate / 12 per month", () => {
  close(monthlyRate(12, "monthly"), 0.01, 1e-12);
  close(monthlyRate(7, "annually"), 0.005654145, 1e-9);
});

test("years to double follows ln 2 / ln(1 + r)", () => {
  close(yearsToDouble(7.2), 9.9696, 0.001);
  assert.equal(yearsToDouble(0), Infinity);
});

test("a lump sum simulation matches the closed form", () => {
  const pts = simulateGrowth({ principal: 10_000, ratePct: 7, months: 120, compounding: "monthly" });
  assert.equal(pts.length, 121);
  close(pts[120].balance, 20_096.61);
  const annual = simulateGrowth({ principal: 10_000, ratePct: 7, months: 120, compounding: "annually" });
  close(annual[120].balance, 19_671.51);
  assert.equal(annual[120].deposited, 10_000);
});

test("monthly deposits at the end of the month match the annuity formula", () => {
  const pts = simulateGrowth({ principal: 0, ratePct: 6, months: 120, compounding: "monthly", deposit: 100, depositEvery: 1, depositAt: "end" });
  close(pts[120].balance, 16_387.93);
  assert.equal(pts[120].deposited, 12_000);
  close(pts[120].interest, 16_387.93 - 12_000);
});

test("SIP deposits at the start of the month reproduce the standard SIP future value", () => {
  const pts = simulateGrowth({ principal: 0, ratePct: 12, months: 120, compounding: "monthly", deposit: 5000, depositEvery: 1, depositAt: "start" });
  close(pts[120].balance, 1_161_695.38);
  close(5000 * annuityFactor(0.01, 120, true), 1_161_695.38);
});

test("step-up raises the deposit once a year", () => {
  const pts = simulateGrowth({ principal: 0, ratePct: 0, months: 24, compounding: "monthly", deposit: 1000, depositEvery: 1, depositAt: "start", stepUpPct: 10 });
  close(pts[24].balance, 12_000 + 13_200, 1e-6);
  close(annuityFactorStepUp(0, 24, 10), 12 + 13.2, 1e-9);
});

test("yearly deposits are made every twelve months", () => {
  const pts = simulateGrowth({ principal: 0, ratePct: 0, months: 36, compounding: "annually", deposit: 500, depositEvery: 12, depositAt: "end" });
  assert.equal(pts[36].deposited, 1500);
  const start = simulateGrowth({ principal: 0, ratePct: 0, months: 36, compounding: "annually", deposit: 500, depositEvery: 12, depositAt: "start" });
  assert.equal(start[1].deposited, 500);
  assert.equal(start[36].deposited, 1500);
});

test("growthByYear splits the totals and keeps a partial last year", () => {
  const pts = simulateGrowth({ principal: 1000, ratePct: 5, months: 30, compounding: "monthly", deposit: 100, depositEvery: 1, depositAt: "end" });
  const years = growthByYear(pts);
  assert.equal(years.length, 3);
  close(years[0].deposits, 1200, 1e-9);
  close(years[2].deposits, 600, 1e-9);
  close(years[2].balance, pts[30].balance, 1e-9);
  close(years.reduce((s, y) => s + y.interest, 0), pts[30].interest, 1e-6);
  assert.deepEqual(growthByYear(simulateGrowth({ principal: 1, ratePct: 5, months: 0, compounding: "annually" })), []);
});

test("required deposit reaches the goal when simulated", () => {
  const i = monthlyRate(4, "monthly");
  const dep = requiredMonthlyDeposit(20_000, 2000, i, 36, false);
  close(dep, 464.77, 0.01);
  const pts = simulateGrowth({ principal: 2000, ratePct: 4, months: 36, compounding: "monthly", deposit: dep, depositEvery: 1, depositAt: "end" });
  close(pts[36].balance, 20_000, 0.01);
  close(requiredMonthlyDeposit(20_000, 2000, i, 36, true), 463.22, 0.01);
});

test("required deposit is negative when current savings already exceed the goal", () => {
  assert.ok(requiredMonthlyDeposit(1000, 5000, 0.003, 12, false) < 0);
});

test("zero rate needs an even split", () => {
  close(requiredMonthlyDeposit(12_000, 0, 0, 12, false), 1000, 1e-9);
});

test("required starting deposit with step-up reaches the goal", () => {
  const first = requiredStartingDeposit(100_000, 5000, 0.005, 120, 5);
  const pts = simulateGrowth({ principal: 5000, ratePct: 6, months: 120, compounding: "monthly", deposit: first, depositEvery: 1, depositAt: "start", stepUpPct: 5 });
  close(pts[120].balance, 100_000, 0.01);
});

test("months to reach a goal matches the required deposit", () => {
  const i = monthlyRate(4, "monthly");
  assert.equal(monthsToReach(20_000, 2000, 464.77, i, false), 36);
  assert.equal(monthsToReach(20_000, 2000, 450, i, false), 38);
  assert.equal(monthsToReach(1000, 1000, 0, 0, false), 0);
  assert.equal(monthsToReach(5000, 1000, 0, 0, false), null);
});

test("EMI matches the standard formula", () => {
  close(emi(1_000_000, 8.5, 240), 8678.23);
  assert.equal(emi(12_000, 0, 12), 1000);
  assert.equal(emi(0, 5, 12), 0);
});

test("loan schedule pays the loan off exactly", () => {
  const s = loanSchedule({ principal: 500_000, annualRatePct: 10, months: 60 });
  assert.equal(s.rows.length, 60);
  assert.equal(s.rows[59].balance, 0);
  close(s.rows.reduce((t, r) => t + r.principal, 0), 500_000);
  close(s.totalPaid, s.rows.length * s.payment, 0.1);
  close(s.totalPaid, 500_000 + s.totalInterest);
});

test("extra payments shorten the loan and save interest", () => {
  const base = loanSchedule({ principal: 1_000_000, annualRatePct: 8.5, months: 240 });
  const faster = loanSchedule({ principal: 1_000_000, annualRatePct: 8.5, months: 240, extraMonthly: 5000 });
  assert.ok(faster.rows.length < base.rows.length);
  assert.ok(faster.totalInterest < base.totalInterest);
  close(faster.rows.reduce((t, r) => t + r.principal + r.extra, 0), 1_000_000);
  assert.equal(faster.rows[faster.rows.length - 1].balance, 0);
  const lump = loanSchedule({ principal: 1_000_000, annualRatePct: 8.5, months: 240, lumpSumYearly: 100_000 });
  assert.ok(lump.rows.length < base.rows.length);
  assert.equal(lump.rows[11].extra, 100_000);
  assert.equal(lump.rows[0].extra, 0);
});

test("zero-rate loans have no interest", () => {
  const s = loanSchedule({ principal: 1200, annualRatePct: 0, months: 12 });
  assert.equal(s.totalInterest, 0);
  assert.equal(s.rows[0].payment, 100);
});

test("yearly loan totals add up", () => {
  const s = loanSchedule({ principal: 120_000, annualRatePct: 12, months: 30 });
  const years = loanByYear(s.rows);
  assert.equal(years.length, 3);
  close(years.reduce((t, y) => t + y.principal, 0), 120_000);
  assert.equal(years[2].balance, 0);
});

test("APR equals the nominal rate without fees and rises with fees", () => {
  const s = loanSchedule({ principal: 100_000, annualRatePct: 12, months: 12 });
  const payments = s.rows.map((r) => r.payment);
  close(aprFromPayments(100_000, payments), 12, 0.001);
  assert.ok(aprFromPayments(98_000, payments) > 12.5);
  assert.equal(aprFromPayments(100_000, [50_000]), 0);
});

test("months to repay a balance with level payments", () => {
  assert.equal(monthsToRepay(12_000, 0, 1000), 12);
  const n = monthsToRepay(100_000, 10, 2000);
  assert.ok(n !== null);
  const sim = loanSchedule({ principal: 100_000, annualRatePct: 10, months: 1000, extraMonthly: 2000 - emi(100_000, 10, 1000) });
  assert.ok(Math.abs(sim.rows.length - (n as number)) <= 1);
  assert.equal(monthsToRepay(100_000, 12, 1000), null);
  assert.equal(monthsToRepay(0, 12, 1000), 0);
});

test("inflation helpers", () => {
  close(inflate(10_000, 3, 10), 13_439.16);
  close(deflate(13_439.16, 3, 10), 10_000, 0.01);
  close(averageRatePct(100, 200, 10), 7.177, 0.001);
  close(realReturnPct(8, 3), 4.854, 0.001);
});

test("durations are described in plain words", () => {
  assert.equal(describeMonths(0), "0 months");
  assert.equal(describeMonths(1), "1 month");
  assert.equal(describeMonths(12), "1 year");
  assert.equal(describeMonths(18), "18 months");
  assert.equal(describeMonths(24), "2 years");
  assert.equal(describeMonths(30), "2 years 6 months");
  assert.equal(describeMonths(37), "3 years 1 month");
  assert.equal(describeYears(0.05), "18 days");
  assert.equal(describeYears(2.5), "2 years 6 months");
  assert.equal(describeYears(Infinity), "—");
});

test("ISO dates parse and month labels roll over the year", () => {
  assert.deepEqual(parseIsoDate("2026-10-05"), { year: 2026, month: 10, day: 5 });
  assert.equal(parseIsoDate("2026-13-05"), null);
  assert.equal(parseIsoDate("nonsense"), null);
  assert.equal(monthLabel("2026-10-05", 0), "Oct 2026");
  assert.equal(monthLabel("2026-10-05", 3), "Jan 2027");
  assert.equal(monthLabel("2026-01-31", 12), "Jan 2027");
  assert.equal(monthLabel("", 1), null);
});
