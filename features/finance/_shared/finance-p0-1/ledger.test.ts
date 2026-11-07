import { test } from "node:test";
import assert from "node:assert/strict";
import {
  BUDGET_GROUPS,
  DEFAULT_BUDGET,
  budgetChecks,
  budgetGroupForCategory,
  budgetToCsvRows,
  categoryTotals,
  dailyTotals,
  daysInMonthKey,
  expensesToCsvRows,
  filterExpenses,
  formatDate,
  lastMonths,
  monthChartLabel,
  monthKey,
  monthTitle,
  monthTotals,
  normalizeBudget,
  normalizeExpenses,
  rowsToBudget,
  rowsToExpenses,
  rule503020,
  shiftMonthKey,
  sortExpenses,
  summarizeBudget,
  summarizeMonth,
  type BudgetItem,
  type ExpenseEntry,
} from "./ledger";

const close = (a: number, b: number, tol = 1e-9) => assert.ok(Math.abs(a - b) <= tol, `${a} vs ${b}`);
const money = (n: number) => `$${n.toFixed(0)}`;

test("month keys", () => {
  assert.equal(monthKey("2026-10-05"), "2026-10");
  assert.equal(monthKey("2026-13-05"), "");
  assert.equal(monthKey(""), "");
  assert.equal(shiftMonthKey("2026-10", 1), "2026-11");
  assert.equal(shiftMonthKey("2026-12", 1), "2027-01");
  assert.equal(shiftMonthKey("2026-01", -1), "2025-12");
  assert.equal(shiftMonthKey("2026-03", -15), "2024-12");
  assert.equal(monthTitle("2026-10"), "October 2026");
  assert.equal(monthTitle(""), "All time");
  assert.equal(daysInMonthKey("2026-02"), 28);
  assert.equal(daysInMonthKey("2028-02"), 29);
  assert.equal(daysInMonthKey("2026-10"), 31);
  assert.equal(formatDate("2026-10-05"), "5 Oct 2026");
  assert.equal(formatDate("nope"), "—");
  assert.equal(monthChartLabel("2026-10"), "Oct '26");
});

test("the example budget adds up", () => {
  const s = summarizeBudget(DEFAULT_BUDGET);
  close(s.income.planned, 4500);
  close(s.expenses.planned, 1350 + 650 + 270 + 200 + 150 + 200 + 310);
  close(s.savings.planned, 900);
  close(s.left.planned, 4500 - 3130 - 900);
  close(s.savingsRatePct ?? 0, 20);
  assert.equal(s.hasActual, false);
  assert.equal(BUDGET_GROUPS.length, 9);
  assert.equal(new Set(DEFAULT_BUDGET.map((i) => i.id)).size, DEFAULT_BUDGET.length);
});

test("planned and actual are totalled separately and blanks count as zero", () => {
  const items: BudgetItem[] = [
    { id: "1", group: "income", name: "Pay", planned: 3000, actual: 3100 },
    { id: "2", group: "food", name: "Groceries", planned: 500, actual: 620 },
    { id: "3", group: "food", name: "Dining", planned: null, actual: 80 },
    { id: "4", group: "savings", name: "Fund", planned: 400, actual: null },
  ];
  const s = summarizeBudget(items);
  assert.deepEqual(s.byGroup.food, { planned: 500, actual: 700 });
  assert.deepEqual(s.left, { planned: 3000 - 500 - 400, actual: 3100 - 700 });
  assert.equal(s.hasActual, true);
  assert.equal(summarizeBudget([]).savingsRatePct, null);
});

test("budget checks", () => {
  const ok = budgetChecks(summarizeBudget(DEFAULT_BUDGET), money);
  assert.ok(ok.some((c) => c.id === "left" && c.tone === "info"));
  assert.ok(ok.some((c) => c.id === "savings" && c.tone === "good")); // exactly 20%
  assert.ok(ok.some((c) => c.id === "housing" && c.tone === "good")); // exactly 30%
  assert.match(ok.find((c) => c.id === "left")?.text ?? "", /\$470/);
  const low = budgetChecks(summarizeBudget([{ id: "1", group: "income", name: "x", planned: 1000, actual: null }, { id: "2", group: "savings", name: "y", planned: 100, actual: null }]), money);
  assert.ok(low.some((c) => c.id === "savings" && c.tone === "warn"));
  const over = budgetChecks(summarizeBudget([{ id: "1", group: "income", name: "x", planned: 1000, actual: null }, { id: "2", group: "housing", name: "y", planned: 1500, actual: null }]), money);
  assert.ok(over.some((c) => c.id === "left" && c.tone === "warn" && /\$500/.test(c.text)));
  assert.ok(over.some((c) => c.id === "housing" && c.tone === "warn"));
  const zero = budgetChecks(summarizeBudget([{ id: "1", group: "income", name: "x", planned: 1000, actual: null }, { id: "2", group: "savings", name: "y", planned: 1000, actual: null }]), money);
  assert.ok(zero.some((c) => c.id === "left" && c.tone === "good"));
  assert.equal(budgetChecks(summarizeBudget([]), money)[0].id, "income");
});

test("50/30/20 shares", () => {
  const r = rule503020(summarizeBudget(DEFAULT_BUDGET));
  assert.ok(r);
  close(r.needsPct, ((1350 + 650 + 270 + 200 + 150 + 200) / 4500) * 100);
  close(r.otherPct, (310 / 4500) * 100);
  close(r.savingsPct, 20);
  assert.equal(rule503020(summarizeBudget([])), null);
});

test("expense categories map to budget groups", () => {
  assert.equal(budgetGroupForCategory("Housing"), "housing");
  assert.equal(budgetGroupForCategory("Utilities & bills"), "utilities");
  assert.equal(budgetGroupForCategory("Travel"), "other");
  assert.equal(budgetGroupForCategory("My custom thing"), "other");
});

test("budget CSV round trip", () => {
  const rows = budgetToCsvRows(DEFAULT_BUDGET);
  assert.deepEqual(rows[0], ["Category", "Item", "Planned", "Actual"]);
  assert.equal(rows.length, DEFAULT_BUDGET.length + 1);
  let n = 0;
  const parsed = rowsToBudget(rows.map((r) => r.map((c) => (c === null ? "" : String(c)))), () => `n${++n}`);
  assert.equal(parsed.length, DEFAULT_BUDGET.length);
  assert.equal(parsed[0].group, "income");
  assert.equal(parsed[2].group, "housing");
  assert.equal(parsed[13].group, "savings");
  assert.equal(parsed[13].planned, 600);
  assert.equal(parsed[0].actual, null);
  assert.throws(() => rowsToBudget([["a", "b"]], () => "x"), /header/);
  assert.throws(() => rowsToBudget([["foo", "bar"], ["1", "2"]], () => "x"), /headers/);
});

test("budget JSON is validated", () => {
  assert.equal(normalizeBudget("nope"), null);
  const items = normalizeBudget({ budget: [{ id: "a", group: "food", name: "Rice", planned: 10, actual: "x" }, 5, { group: "weird", name: "Z", planned: 1 }] });
  assert.ok(items);
  assert.equal(items.length, 2);
  assert.equal(items[0].actual, null);
  assert.equal(items[1].group, "other");
});

const E = (id: string, date: string, amount: number, category: string, note = ""): ExpenseEntry => ({ id, date, amount, category, note });
const entries: ExpenseEntry[] = [
  E("1", "2026-09-10", 100, "Food", "Groceries"),
  E("2", "2026-09-20", 50, "Transport"),
  E("3", "2026-10-01", 200, "Housing", "Rent top-up"),
  E("4", "2026-10-01", 30, "Food", "Lunch"),
  E("5", "2026-10-15", 70, "Food", "Groceries again"),
  E("6", "2026-08-31", 10, "Food"),
];

test("filters by month, category and text", () => {
  assert.equal(filterExpenses(entries, { month: "2026-10" }).length, 3);
  assert.equal(filterExpenses(entries, { month: "2026-10", category: "Food" }).length, 2);
  assert.equal(filterExpenses(entries, { category: "all" }).length, 6);
  assert.equal(filterExpenses(entries, { query: "GROCER" }).length, 2);
  assert.equal(filterExpenses(entries, { query: "transport" }).length, 1);
  assert.equal(filterExpenses(entries, { month: "" }).length, 6);
});

test("sorting puts the newest first and keeps insertion order within a day", () => {
  const sorted = sortExpenses(entries);
  assert.deepEqual(sorted.map((e) => e.id), ["5", "4", "3", "2", "1", "6"]);
});

test("category and month totals", () => {
  const cats = categoryTotals(entries);
  assert.deepEqual(cats.map((c) => [c.category, c.total, c.count]), [["Housing", 200, 1], ["Food", 210, 4], ["Transport", 50, 1]].sort((a, b) => (b[1] as number) - (a[1] as number)));
  const months = monthTotals(entries);
  assert.deepEqual(months.map((m) => [m.month, m.total, m.count, m.topCategory]), [["2026-08", 10, 1, "Food"], ["2026-09", 150, 2, "Food"], ["2026-10", 300, 3, "Housing"]]);
});

test("daily totals and the last months", () => {
  const days = dailyTotals(entries, "2026-10");
  assert.equal(days.length, 31);
  assert.equal(days[0], 230);
  assert.equal(days[14], 70);
  assert.equal(days.reduce((s, x) => s + x, 0), 300);
  const six = lastMonths(entries, "2026-10", 6);
  assert.deepEqual(six.map((m) => m.month), ["2026-05", "2026-06", "2026-07", "2026-08", "2026-09", "2026-10"]);
  assert.deepEqual(six.map((m) => m.total), [0, 0, 0, 10, 150, 300]);
});

test("month summary", () => {
  const s = summarizeMonth(entries, "2026-10", 15);
  assert.equal(s.total, 300);
  assert.equal(s.count, 3);
  close(s.perDay, 20);
  assert.equal(s.top?.category, "Housing");
  assert.equal(s.biggest?.id, "3");
  assert.equal(s.prevTotal, 150);
  close(s.changePct ?? 0, 100);
  const first = summarizeMonth(entries, "2026-08");
  assert.equal(first.changePct, null);
  close(first.perDay, 10 / 31);
  const empty = summarizeMonth(entries, "2027-01");
  assert.equal(empty.total, 0);
  assert.equal(empty.top, null);
  assert.equal(empty.biggest, null);
});

test("expense CSV round trip and skipped rows", () => {
  const rows = expensesToCsvRows(entries);
  assert.deepEqual(rows[0], ["Date", "Category", "Note", "Amount"]);
  assert.equal(rows[1][0], "2026-10-15");
  let n = 0;
  const parsed = rowsToExpenses(rows.map((r) => r.map(String)), () => `n${++n}`);
  assert.equal(parsed.entries.length, 6);
  assert.equal(parsed.skipped, 0);
  const messy = rowsToExpenses([["Date", "Amount", "Description"], ["2026-10-01", "$1,200.50", "Rent"], ["05/10/2026", "5", "bad date"], ["2026-10-02", "abc", "bad amount"], ["2026-10-03", "-4", "negative"]], () => "x");
  assert.equal(messy.entries.length, 1);
  assert.equal(messy.entries[0].amount, 1200.5);
  assert.equal(messy.entries[0].category, "Other expenses");
  assert.equal(messy.skipped, 3);
  assert.throws(() => rowsToExpenses([["a", "b"], ["1", "2"]], () => "x"), /headers/);
});

test("expense JSON is validated", () => {
  assert.equal(normalizeExpenses({}), null);
  const ok = normalizeExpenses({ expenses: [{ id: "a", date: "2026-10-01", amount: 5, category: "Food", note: "x" }, { date: "bad", amount: 5 }, { date: "2026-10-01", amount: -1 }, null] });
  assert.ok(ok);
  assert.equal(ok.length, 1);
  assert.equal(ok[0].category, "Food");
  assert.equal(normalizeExpenses([{ date: "2026-10-01", amount: 3 }])?.[0].category, "Other expenses");
});
