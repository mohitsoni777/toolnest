import { test } from "node:test";
import assert from "node:assert/strict";
import {
  balanceAfter,
  balanceByYear,
  byYear,
  effectiveAnnualRate,
  effectiveRateFromPayments,
  emi,
  loanForEmi,
  monthsToRepay,
  monthsToSave,
  simulateLoan,
} from "./loan";

const close = (a: number, b: number, tol = 0.01) => assert.ok(Math.abs(a - b) <= tol, `${a} is not within ${tol} of ${b}`);

test("EMI matches the standard formula", () => {
  close(emi(1_000_000, 8.5, 240), 8678.23, 0.005);
  close(emi(350_000, 6.5, 360), 2212.24, 0.005);
  close(emi(5_000_000, 8.5, 240), 43391.16, 0.005);
});

test("zero interest splits the principal evenly", () => {
  assert.equal(emi(12_000, 0, 12), 1000);
  assert.equal(emi(0, 8, 12), 0);
  assert.equal(emi(1000, 8, 0), 0);
});

test("loanForEmi is the inverse of emi", () => {
  close(loanForEmi(40_000, 8.5, 240), 4_609_233.59, 0.01);
  close(loanForEmi(emi(250_000, 7.25, 180), 7.25, 180), 250_000, 1e-6);
  assert.equal(loanForEmi(1000, 0, 10), 10_000);
});

test("balanceAfter agrees with the schedule", () => {
  close(balanceAfter(350_000, 6.5, 360, 60), 327_638.42, 0.01);
  const rows = simulateLoan({ principal: 350_000, annualRatePct: 6.5, months: 360 }).rows;
  close(rows[59].balance, balanceAfter(350_000, 6.5, 360, 60), 1e-6);
  assert.equal(balanceAfter(350_000, 6.5, 360, 360), 0);
});

test("a plain schedule pays the loan off exactly in the scheduled months", () => {
  const res = simulateLoan({ principal: 500_000, annualRatePct: 10, months: 60 });
  assert.equal(res.rows.length, 60);
  assert.equal(res.months, 60);
  assert.equal(res.rows[59].balance, 0);
  close(res.rows.reduce((s, r) => s + r.principal, 0), 500_000, 1e-6);
  close(res.totalInterest, emi(500_000, 10, 60) * 60 - 500_000, 1e-6);
  close(res.totalPaid, 500_000 + res.totalInterest, 1e-6);
});

test("an extra monthly payment ends the loan when the closed form says it should", () => {
  const base = emi(350_000, 6.5, 360);
  const res = simulateLoan({ principal: 350_000, annualRatePct: 6.5, months: 360, extraMonthly: 200 });
  assert.equal(res.rows.length, 286);
  assert.equal(monthsToRepay(350_000, 6.5, base + 200), 286);
  assert.equal(res.rows[285].balance, 0);
  const plain = simulateLoan({ principal: 350_000, annualRatePct: 6.5, months: 360 });
  assert.ok(res.totalInterest < plain.totalInterest);
  close(res.totalPaid, 350_000 + res.totalInterest, 1e-6);
});

test("a one-time prepayment can shorten the tenure or lower the EMI", () => {
  const shorter = simulateLoan({
    principal: 1_000_000,
    annualRatePct: 9,
    months: 120,
    lumpSums: [{ month: 12, amount: 200_000 }],
    prepayMode: "tenure",
  });
  assert.ok(shorter.rows.length < 120);
  assert.equal(shorter.rows[11].extra, 200_000);
  assert.equal(shorter.rows[shorter.rows.length - 1].balance, 0);

  const lower = simulateLoan({
    principal: 1_000_000,
    annualRatePct: 9,
    months: 120,
    lumpSums: [{ month: 12, amount: 200_000 }],
    prepayMode: "emi",
  });
  assert.equal(lower.rows.length, 120);
  const balanceAfterLump = lower.rows[11].balance;
  close(lower.rows[12].installment, emi(balanceAfterLump, 9, 108), 1e-6);
  assert.ok(lower.rows[12].installment < lower.rows[11].installment);
  // Keeping the EMI saves more interest than keeping the tenure.
  assert.ok(shorter.totalInterest < lower.totalInterest);
});

test("a prepayment larger than the balance only clears the balance", () => {
  const res = simulateLoan({ principal: 100_000, annualRatePct: 8, months: 24, lumpSums: [{ month: 2, amount: 5_000_000 }] });
  assert.equal(res.rows.length, 2);
  assert.equal(res.rows[1].balance, 0);
  close(res.rows[1].extra, 100_000 - res.rows[0].principal - res.rows[1].principal, 1e-6);
});

test("yearly prepayment lands on every twelfth month", () => {
  const res = simulateLoan({ principal: 2_000_000, annualRatePct: 8.5, months: 240, yearlyPrepay: 50_000 });
  assert.equal(res.rows[11].extra, 50_000);
  assert.equal(res.rows[10].extra, 0);
  assert.equal(res.rows[23].extra, 50_000);
  assert.ok(res.rows.length < 240);
});

test("a step-up plan clears the loan sooner and repays the full principal", () => {
  const plain = simulateLoan({ principal: 3_000_000, annualRatePct: 9, months: 240 });
  const stepped = simulateLoan({ principal: 3_000_000, annualRatePct: 9, months: 240, stepUpPct: 5 });
  assert.ok(stepped.rows.length < plain.rows.length);
  assert.ok(stepped.totalInterest < plain.totalInterest);
  close(stepped.rows.reduce((s, r) => s + r.principal, 0), 3_000_000, 1e-4);
  close(stepped.rows[12].installment, emi(3_000_000, 9, 240) * 1.05, 1e-6);
  assert.equal(stepped.rows[stepped.rows.length - 1].balance, 0);
});

test("yearly totals add up", () => {
  const res = simulateLoan({ principal: 120_000, annualRatePct: 12, months: 30, extraMonthly: 500 });
  const years = byYear(res.rows);
  assert.equal(years.length, Math.ceil(res.rows.length / 12));
  close(years.reduce((s, y) => s + y.principal + y.extra, 0), 120_000, 1e-6);
  close(years.reduce((s, y) => s + y.interest, 0), res.totalInterest, 1e-6);
  assert.equal(years[years.length - 1].balance, 0);
});

test("invalid loans give an empty schedule", () => {
  assert.equal(simulateLoan({ principal: 0, annualRatePct: 8, months: 12 }).rows.length, 0);
  assert.equal(simulateLoan({ principal: 1000, annualRatePct: 8, months: 0 }).rows.length, 0);
});

test("effective rate equals the nominal rate without fees and rises with fees", () => {
  const pay = emi(5_000_000, 8.5, 240);
  close(effectiveAnnualRate(5_000_000, 0, pay, 240) ?? 0, 8.5, 1e-6);
  close(effectiveAnnualRate(5_000_000, 50_000, pay, 240) ?? 0, 8.6382, 0.0005);
  assert.equal(effectiveAnnualRate(100, 200, 10, 12), null);
});

test("monthsToRepay handles a payment that never clears the interest", () => {
  assert.equal(monthsToRepay(100_000, 12, 900), null);
  assert.equal(monthsToRepay(12_000, 0, 1_000), 12);
});

test("monthsToSave with and without returns", () => {
  assert.equal(monthsToSave(80_000, 10_000, 1_500, 0), 47);
  assert.equal(monthsToSave(80_000, 10_000, 1_500, 6), 41);
  assert.equal(monthsToSave(50_000, 60_000, 0), 0);
  assert.equal(monthsToSave(50_000, 0, 0), null);
});

test("balanceByYear starts at the principal and stays at zero after payoff", () => {
  const res = simulateLoan({ principal: 120_000, annualRatePct: 9, months: 30 });
  const series = balanceByYear(120_000, res.rows, 5);
  assert.equal(series.length, 6);
  assert.equal(series[0], 120_000);
  close(series[1], res.rows[11].balance, 1e-9);
  close(series[2], res.rows[23].balance, 1e-9);
  assert.equal(series[3], 0);
  assert.equal(series[5], 0);
});

test("effectiveRateFromPayments agrees with the closed form and handles prepayments", () => {
  const res = simulateLoan({ principal: 5_000_000, annualRatePct: 8.5, months: 240 });
  const payments = res.rows.map((r) => r.installment + r.extra);
  close(effectiveRateFromPayments(5_000_000, payments) ?? NaN, 8.5, 1e-6);
  close(effectiveRateFromPayments(4_950_000, payments) ?? NaN, effectiveAnnualRate(5_000_000, 50_000, emi(5_000_000, 8.5, 240), 240) ?? NaN, 1e-6);
  // Prepaying shortens the loan, so a given fee costs more per year of borrowing.
  const fast = simulateLoan({ principal: 5_000_000, annualRatePct: 8.5, months: 240, yearlyPrepay: 100_000 });
  const fastRate = effectiveRateFromPayments(4_950_000, fast.rows.map((r) => r.installment + r.extra)) ?? NaN;
  assert.ok(fastRate > (effectiveRateFromPayments(4_950_000, payments) ?? NaN));
  assert.equal(effectiveRateFromPayments(0, payments), null);
  assert.equal(effectiveRateFromPayments(100, []), null);
});
