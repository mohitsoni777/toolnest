import { test } from "node:test";
import assert from "node:assert/strict";
import { assessEligibility, EligibilityError, type EligibilityInput } from "./logic";

const close = (a: number, b: number, tol = 0.01) => assert.ok(Math.abs(a - b) <= tol, `${a} is not within ${tol} of ${b}`);

const base: EligibilityInput = {
  income: 100_000,
  coApplicantIncome: 0,
  otherIncome: 0,
  expenses: 45_000,
  existingEmi: 10_000,
  annualRatePct: 8.75,
  tenureMonths: 240,
  age: null,
  maxAgeAtEnd: 65,
  foirPct: 50,
  savingsPct: 10,
  propertyPrice: null,
  ltvPct: 80,
};

test("maximum and comfortable EMI for a ₹1 lakh income", () => {
  const r = assessEligibility(base);
  assert.equal(r.maxEmi, 40_000);
  assert.equal(r.freeCash, 45_000);
  assert.equal(r.comfortableEmi, 35_000);
  close(r.maxLoan, 4_526_368.14, 0.01);
  close(r.comfortableLoan, 3_960_572.12, 0.01);
  close(r.maxLoanEmi, 40_000, 1e-6);
  assert.equal(r.tenureMonths, 240);
  assert.equal(r.tenureCapped, false);
  assert.equal(r.ltvCap, null);
  assert.equal(r.downPaymentAtMax, null);
});

test("the sensitivity table follows the EMI limit", () => {
  const r = assessEligibility(base);
  assert.deepEqual(r.bands.map((b) => b.foirPct), [30, 40, 50, 60]);
  close(r.bands[0].loan, 2_263_184.07, 0.01);
  close(r.bands[1].loan, 3_394_776.11, 0.01);
  close(r.bands[3].loan, 5_657_960.18, 0.01);
  assert.equal(r.bands[2].emi, 40_000);
});

test("a longer tenure raises eligibility", () => {
  const r = assessEligibility(base);
  const years = r.byTenure.map((t) => t.years);
  assert.deepEqual(years, [5, 10, 15, 20, 25, 30]);
  close(r.byTenure[0].loan, 1_938_244.36, 0.01);
  close(r.byTenure[5].loan, 5_084_527.69, 0.01);
  for (let i = 1; i < r.byTenure.length; i++) assert.ok(r.byTenure[i].loan > r.byTenure[i - 1].loan);
});

test("co-applicant and other income raise the limit", () => {
  const r = assessEligibility({ ...base, coApplicantIncome: 40_000, otherIncome: 10_000 });
  assert.equal(r.totalIncome, 150_000);
  assert.equal(r.maxEmi, 65_000);
});

test("existing EMIs can use up the whole allowance", () => {
  const r = assessEligibility({ ...base, existingEmi: 60_000 });
  assert.equal(r.maxEmi, 0);
  assert.equal(r.maxLoan, 0);
  assert.equal(r.comfortableLoan, 0);
});

test("high expenses lower the comfortable figure but not the lender's maximum", () => {
  const r = assessEligibility({ ...base, expenses: 80_000 });
  assert.equal(r.maxEmi, 40_000);
  assert.equal(r.freeCash, 10_000);
  assert.equal(r.comfortableEmi, 0);
});

test("age caps the tenure", () => {
  const r = assessEligibility({ ...base, age: 50, maxAgeAtEnd: 65 });
  assert.equal(r.tenureMonths, 180);
  assert.equal(r.tenureCapped, true);
  assert.deepEqual(r.byTenure.map((t) => t.years), [5, 10, 15]);
  close(r.maxLoan, 4_002_206.61, 0.01);
  assert.throws(() => assessEligibility({ ...base, age: 64.5, maxAgeAtEnd: 65 }), EligibilityError);
});

test("loan-to-value caps the loan when a property price is given", () => {
  const r = assessEligibility({ ...base, propertyPrice: 5_000_000, ltvPct: 80 });
  assert.equal(r.ltvCap, 4_000_000);
  assert.equal(r.maxLoan, 4_000_000);
  assert.equal(r.ltvLimited, true);
  assert.equal(r.downPaymentAtMax, 1_000_000);
  close(r.comfortableLoan, 3_960_572.12, 0.01);
  const high = assessEligibility({ ...base, propertyPrice: 9_000_000 });
  assert.equal(high.ltvLimited, false);
  close(high.maxLoan, 4_526_368.14, 0.01);
  assert.equal(high.downPaymentAtMax, 9_000_000 - high.maxLoan);
});
