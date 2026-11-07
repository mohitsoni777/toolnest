import { test } from "node:test";
import assert from "node:assert/strict";
import { BUDGET_GROUPS, DEFAULT_BUDGET, budgetToCsvRows, rowsToBudget, rule503020, summarizeBudget, type BudgetItem } from "./logic";

const close = (a: number, b: number, tol = 1e-9) => assert.ok(Math.abs(a - b) <= tol, `${a} vs ${b}`);

test("the planner has the groups from the spec", () => {
  const labels = BUDGET_GROUPS.map((g) => g.label);
  for (const wanted of ["Income", "Housing", "Food", "Transport", "Savings & investments", "Other expenses"]) assert.ok(labels.includes(wanted), wanted);
});

test("the example budget: $4,500 income, 20% savings, $470 left to assign", () => {
  const s = summarizeBudget(DEFAULT_BUDGET);
  close(s.income.planned, 4500);
  close(s.expenses.planned, 3130);
  close(s.savings.planned, 900);
  close(s.left.planned, 470);
  close(s.savingsRatePct ?? 0, 20);
  const rule = rule503020(s);
  assert.ok(rule);
  close(rule.needsPct + rule.otherPct + rule.savingsPct + (470 / 4500) * 100, 100, 1e-9);
});

test("income minus expenses minus savings is what is left", () => {
  const items: BudgetItem[] = [
    { id: "1", group: "income", name: "Pay", planned: 2500, actual: 2500 },
    { id: "2", group: "housing", name: "Rent", planned: 1000, actual: 1000 },
    { id: "3", group: "food", name: "Food", planned: 400, actual: 450 },
    { id: "4", group: "savings", name: "Fund", planned: 300, actual: 300 },
  ];
  const s = summarizeBudget(items);
  assert.deepEqual(s.left, { planned: 800, actual: 750 });
});

test("a budget survives a CSV export and import", () => {
  let n = 0;
  const rows = budgetToCsvRows(DEFAULT_BUDGET).map((r) => r.map((c) => (c === null ? "" : String(c))));
  const back = rowsToBudget(rows, () => `x${++n}`);
  const a = summarizeBudget(DEFAULT_BUDGET);
  const b = summarizeBudget(back);
  assert.deepEqual(b.income, a.income);
  assert.deepEqual(b.expenses, a.expenses);
  assert.deepEqual(b.savings, a.savings);
});
