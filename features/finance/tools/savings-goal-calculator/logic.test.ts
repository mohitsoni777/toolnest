import { test } from "node:test";
import assert from "node:assert/strict";
import { goalAtMonth, monthsToGoal, planDeposit, type GoalInput } from "./logic";

const close = (a: number, b: number, tol = 0.01) => assert.ok(Math.abs(a - b) <= tol, `${a} vs ${b}`);
const base: GoalInput = { goal: 20_000, inflationPct: 0, current: 2000, ratePct: 4, atStart: false };

test("$20,000 in 3 years from $2,000 at 4%", () => {
  const p = planDeposit(base, 36);
  close(p.deposit, 464.77);
  close(p.target, 20_000);
  close(p.currentGrown, 2254.54);
  assert.equal(p.alreadyThere, false);
  close(p.points[36].balance, 20_000, 0.01);
  close(p.points[36].deposited, 2000 + 36 * 464.765, 0.1);
});

test("saving at the start of the month needs a little less", () => {
  const end = planDeposit(base, 36).deposit;
  const start = planDeposit({ ...base, atStart: true }, 36).deposit;
  close(start, 463.22);
  assert.ok(start < end);
});

test("inflation raises the goal", () => {
  close(goalAtMonth({ goal: 20_000, inflationPct: 3 }, 36), 21_854.54);
  const p = planDeposit({ ...base, inflationPct: 3 }, 36);
  close(p.target, 21_854.54);
  assert.ok(p.deposit > 464.77);
});

test("current savings that already reach the goal need no deposits", () => {
  const p = planDeposit({ ...base, current: 19_000 }, 36);
  assert.equal(p.alreadyThere, true);
  assert.equal(p.deposit, 0);
});

test("zero interest is an even split", () => {
  close(planDeposit({ ...base, ratePct: 0, current: 0 }, 20).deposit, 1000);
});

test("months to reach the goal with a fixed deposit", () => {
  assert.equal(monthsToGoal(base, 400), 42);
  assert.equal(monthsToGoal({ ...base, current: 20_000 }, 0), 0);
  assert.equal(monthsToGoal({ ...base, ratePct: 0 }, 0), null);
  const slower = monthsToGoal({ ...base, inflationPct: 5 }, 400);
  assert.ok(slower !== null && slower > 42);
});
