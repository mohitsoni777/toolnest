import { test } from "node:test";
import assert from "node:assert/strict";
import { sip, sipClosedForm } from "./logic";

const close = (a: number, b: number, tol = 0.01) => assert.ok(Math.abs(a - b) <= tol, `${a} vs ${b}`);
const base = { monthly: 5000, ratePct: 12, months: 120, stepUpPct: 0, lump: 0, inflationPct: 0 };

test("₹5,000 a month at 12% for 10 years", () => {
  const r = sip(base);
  close(r.futureValue, 1_161_695.38);
  close(r.invested, 600_000);
  close(r.returns, 561_695.38);
  close(r.realValue, r.futureValue);
  assert.equal(r.lastMonthly, 5000);
});

test("simulation matches the closed form", () => {
  for (const [m, rate, n] of [[10_000, 12, 180], [1000, 10, 60], [500, 8, 360], [750, 0, 24]]) {
    close(sip({ ...base, monthly: m, ratePct: rate, months: n }).futureValue, sipClosedForm(m, rate, n), 1e-6);
  }
  close(sipClosedForm(10_000, 12, 180), 5_045_760.0, 0.01);
});

test("annual step-up", () => {
  const r = sip({ ...base, monthly: 10_000, months: 180, stepUpPct: 10 });
  close(r.futureValue, 8_683_849.43, 0.01);
  close(r.invested, 3_812_697.8, 0.1);
  close(r.lastMonthly, 10_000 * 1.1 ** 14, 1e-6);
});

test("lump sum is added on top of the installments", () => {
  const r = sip({ ...base, monthly: 10_000, months: 180, lump: 100_000 });
  close(r.futureValue, 5_645_340.19, 0.01);
  close(r.invested, 1_900_000);
});

test("inflation-adjusted value", () => {
  const r = sip({ ...base, inflationPct: 6 });
  close(r.realValue, 648_684.63, 0.01);
});

test("yearly rows end at the full period", () => {
  const r = sip({ ...base, months: 30 });
  assert.equal(r.years.length, 3);
  close(r.years[2].balance, r.futureValue, 1e-6);
  close(r.years.reduce((s, y) => s + y.deposits, 0), 150_000, 1e-6);
});
