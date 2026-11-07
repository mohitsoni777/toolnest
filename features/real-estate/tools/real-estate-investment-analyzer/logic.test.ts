import { test } from "node:test";
import assert from "node:assert/strict";
import { projectInvestment, type InvestInput } from "../../_shared/real-estate-p0-1/invest";
import { equitySeries, scorecard, type ScorecardInput } from "./logic";

const input: InvestInput = {
  price: 300_000,
  closingCostPct: 3,
  upfrontCosts: 5_000,
  downPaymentPct: 25,
  loanRatePct: 6.75,
  loanYears: 30,
  monthlyRent: 2_200,
  rentGrowthPct: 3,
  vacancyPct: 5,
  managementPct: 8,
  annualExpenses: 7_200,
  expenseGrowthPct: 3,
  appreciationPct: 4,
  sellingCostPct: 5,
  holdYears: 10,
};

const targets: ScorecardInput = { targetCashOnCashPct: 8, targetIrrPct: 10, loanRatePct: 6.75, hasLoan: true, monthlyRent: 2_200, price: 300_000 };

test("the scorecard compares year-1 figures with the targets", () => {
  const r = projectInvestment(input);
  const checks = scorecard(r, targets);
  const byId = Object.fromEntries(checks.map((c) => [c.id, c]));
  assert.deepEqual(checks.map((c) => c.id), ["cashflow", "coc", "irr", "leverage", "dscr", "occupancy", "rent-to-price"]);
  assert.equal(byId.cashflow.status, r.years[0].cashFlow >= 0 ? "pass" : "fail");
  assert.equal(byId.coc.value, r.cashOnCashPct);
  assert.equal(byId.coc.status, r.cashOnCashPct >= 8 ? "pass" : "fail");
  assert.equal(byId.leverage.status, r.capRatePct >= 6.75 ? "pass" : "fail");
  assert.equal(byId.dscr.value, r.dscr);
  // $2,200 on $300,000 is 0.73%, below the 1% rule of thumb.
  assert.equal(byId["rent-to-price"].status, "fail");
  assert.ok(Math.abs((byId["rent-to-price"].value ?? 0) - 0.7333) < 0.001);
});

test("all-cash scorecards leave out the loan checks", () => {
  const r = projectInvestment({ ...input, downPaymentPct: 100 });
  const checks = scorecard(r, { ...targets, hasLoan: false });
  assert.deepEqual(checks.map((c) => c.id), ["cashflow", "coc", "irr", "occupancy", "rent-to-price"]);
  assert.equal(checks[0].status, "pass");
});

test("a strong property passes every check", () => {
  const r = projectInvestment({ ...input, price: 150_000, monthlyRent: 2_000, downPaymentPct: 40, loanRatePct: 5, appreciationPct: 5 });
  const checks = scorecard(r, { ...targets, loanRatePct: 5, monthlyRent: 2_000, price: 150_000 });
  for (const c of checks) assert.equal(c.status, "pass", c.id);
});

test("IRR that cannot be computed is informational", () => {
  const r = projectInvestment({ ...input, monthlyRent: 0, annualExpenses: 0, appreciationPct: -100, holdYears: 3 });
  const irr = scorecard(r, targets).find((c) => c.id === "irr");
  assert.equal(irr?.status, "info");
});

test("equity series starts at purchase and ends at the exit year", () => {
  const r = projectInvestment(input);
  const s = equitySeries(r, 300_000);
  assert.equal(s.labels.length, 11);
  assert.equal(s.labels[0], "Y0");
  assert.equal(s.value[0], 300_000);
  assert.equal(s.loan[0], 225_000);
  assert.equal(s.equity[0], 75_000);
  assert.ok(s.equity[10] > s.equity[0]);
  assert.ok(s.loan[10] < s.loan[0]);
  assert.equal(s.equity[10], r.exitValue - r.loanPayoff);
});
