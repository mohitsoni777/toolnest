import { test } from "node:test";
import assert from "node:assert/strict";
import { plan, futureValue, growth, type PlanInput } from "./logic";

const base: PlanInput = { balance: 400000, months: 36, reason: "education", used: 0, need: 0, employed: true, yearsToRetire: 20, rate: 8.25 };

test("25% stays, 75% can be withdrawn", () => {
  const p = plan(base);
  assert.equal(p.minBalance, 100000);
  assert.equal(p.eligibleBalance, 300000);
  assert.equal(p.maxWithdrawal, 300000);
  assert.equal(p.suggested, 300000);
  assert.equal(p.allowed, true);
});

test("need below max is suggested as-is, above max gives shortfall", () => {
  assert.equal(plan({ ...base, need: 50000 }).suggested, 50000);
  const p = plan({ ...base, need: 350000 });
  assert.equal(p.suggested, 300000);
  assert.equal(p.shortfall, 50000);
});

test("under 12 months membership blocks withdrawal while employed", () => {
  const p = plan({ ...base, months: 8 });
  assert.equal(p.allowed, false);
  assert.deepEqual(p.problems[0], { code: "months", need: 12, have: 8 });
  assert.equal(p.suggested, 0);
});

test("exit route works under 12 months only after leaving the job", () => {
  assert.equal(plan({ ...base, months: 8, reason: "exit", employed: false }).allowed, true);
  assert.equal(plan({ ...base, months: 8, reason: "exit", employed: true }).problems[0].code, "exit-employed");
});

test("usage limits", () => {
  assert.equal(plan({ ...base, reason: "marriage", used: 4 }).timesLeft, 1);
  assert.equal(plan({ ...base, reason: "marriage", used: 5 }).allowed, false);
  assert.equal(plan({ ...base, reason: "special", used: 2 }).problems[0].code, "limit");
  assert.equal(plan({ ...base, reason: "illness", used: 40 }).timesLeft, null);
});

test("minimum withdrawal of 1000", () => {
  const p = plan({ ...base, balance: 1200 });
  assert.equal(p.allowed, false);
  assert.equal(p.problems[0].code, "min-withdrawal");
});

test("zero balance", () => {
  assert.equal(plan({ ...base, balance: 0 }).problems[0].code, "balance");
});

test("retirement cost compounds yearly", () => {
  assert.equal(Math.round(futureValue(100000, 8.25, 10)), 220942);
  assert.equal(plan({ ...base, need: 100000, yearsToRetire: 10 }).retirementCost, 220942.39);
  assert.equal(futureValue(5000, 8, 0), 5000);
});

test("growth table", () => {
  const g = growth(100000, 20000, 10, 2);
  assert.equal(g.length, 3);
  assert.deepEqual(g[2], { year: 2, without: 121000, with: 96800 });
});
