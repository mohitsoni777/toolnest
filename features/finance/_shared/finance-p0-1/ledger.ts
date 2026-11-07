/**
 * Data model and pure helpers for the budget planner, the expense tracker and the finance dashboard.
 * No React, no DOM, no clock: anything that needs "today" receives it as an argument.
 */
import { parseIsoDate } from "./math";

/* ------------------------------------------------------------------ */
/* Dates                                                               */
/* ------------------------------------------------------------------ */

const MONTH_NAMES = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

/** "2026-10" for a valid ISO date, otherwise "". */
export function monthKey(iso: string): string {
  return parseIsoDate(iso) ? iso.slice(0, 7) : "";
}

export function isMonthKey(key: string): boolean {
  return /^\d{4}-(0[1-9]|1[0-2])$/.test(key);
}

/** The month `delta` months after (or before, when negative) `key`. */
export function shiftMonthKey(key: string, delta: number): string {
  if (!isMonthKey(key)) return key;
  const idx = Number(key.slice(0, 4)) * 12 + (Number(key.slice(5, 7)) - 1) + delta;
  return `${String(Math.floor(idx / 12)).padStart(4, "0")}-${String((idx % 12) + 1).padStart(2, "0")}`;
}

/** "October 2026". */
export function monthTitle(key: string): string {
  if (!isMonthKey(key)) return "All time";
  return `${MONTH_NAMES[Number(key.slice(5, 7)) - 1]} ${key.slice(0, 4)}`;
}

/** "Oct 2026". */
export function monthShort(key: string): string {
  return isMonthKey(key) ? `${MONTH_NAMES[Number(key.slice(5, 7)) - 1].slice(0, 3)} ${key.slice(0, 4)}` : "—";
}

/** "5 Oct 2026" for an ISO date, "—" when it is not a valid date. */
export function formatDate(iso: string): string {
  const d = parseIsoDate(iso);
  return d ? `${d.day} ${MONTH_NAMES[d.month - 1].slice(0, 3)} ${d.year}` : "—";
}

/** "Oct '26", compact enough for chart labels. */
export function monthChartLabel(key: string): string {
  return isMonthKey(key) ? `${MONTH_NAMES[Number(key.slice(5, 7)) - 1].slice(0, 3)} '${key.slice(2, 4)}` : "—";
}

export function daysInMonthKey(key: string): number {
  if (!isMonthKey(key)) return 30;
  return new Date(Date.UTC(Number(key.slice(0, 4)), Number(key.slice(5, 7)), 0)).getUTCDate();
}

/** The month of an ISO date as a number of months since year 0, for comparisons. */
export function monthIndex(key: string): number {
  return isMonthKey(key) ? Number(key.slice(0, 4)) * 12 + Number(key.slice(5, 7)) - 1 : 0;
}

/* ------------------------------------------------------------------ */
/* Budget                                                              */
/* ------------------------------------------------------------------ */

export type BudgetGroup = "income" | "housing" | "food" | "transport" | "utilities" | "health" | "debt" | "savings" | "other";
export type BudgetKind = "income" | "expense" | "savings";

export interface BudgetGroupDef {
  key: BudgetGroup;
  label: string;
  kind: BudgetKind;
  hint: string;
  suggestions: string[];
}

export const BUDGET_GROUPS: BudgetGroupDef[] = [
  {
    key: "income",
    label: "Income",
    kind: "income",
    hint: "Money you expect each month, after tax.",
    suggestions: ["Salary (take-home)", "Freelance or business income", "Rental income", "Interest and dividends", "Other income"],
  },
  { key: "housing", label: "Housing", kind: "expense", hint: "Rent or mortgage and upkeep.", suggestions: ["Rent or mortgage", "Property tax", "Maintenance and repairs", "Home insurance"] },
  { key: "food", label: "Food", kind: "expense", hint: "Groceries and eating out.", suggestions: ["Groceries", "Eating out", "Coffee and snacks"] },
  { key: "transport", label: "Transport", kind: "expense", hint: "Getting around.", suggestions: ["Fuel", "Public transport or cabs", "Vehicle insurance", "Vehicle maintenance", "Parking and tolls"] },
  { key: "utilities", label: "Utilities & bills", kind: "expense", hint: "Regular household bills.", suggestions: ["Electricity", "Water and gas", "Internet", "Mobile phone"] },
  { key: "health", label: "Health & insurance", kind: "expense", hint: "Medical costs and insurance premiums.", suggestions: ["Health insurance", "Medicines", "Doctor visits", "Life insurance"] },
  { key: "debt", label: "Debt payments", kind: "expense", hint: "Loan EMIs and credit card payments.", suggestions: ["Loan EMI", "Credit card payment", "Student loan"] },
  { key: "savings", label: "Savings & investments", kind: "savings", hint: "Money you set aside for later.", suggestions: ["Emergency fund", "Retirement", "Investments or SIP", "Goal fund"] },
  {
    key: "other",
    label: "Other expenses",
    kind: "expense",
    hint: "Everything else you spend on.",
    suggestions: ["Entertainment", "Shopping and personal care", "Subscriptions", "Travel", "Gifts and donations", "Education"],
  },
];

export const BUDGET_GROUP_BY_KEY: Record<BudgetGroup, BudgetGroupDef> = Object.fromEntries(BUDGET_GROUPS.map((g) => [g.key, g])) as Record<BudgetGroup, BudgetGroupDef>;

/** Budget groups that count as "needs" in the 50/30/20 rule of thumb. */
export const NEEDS_GROUPS: BudgetGroup[] = ["housing", "food", "transport", "utilities", "health", "debt"];

export interface BudgetItem {
  id: string;
  group: BudgetGroup;
  name: string;
  planned: number | null;
  actual: number | null;
}

/** An example monthly budget shown the first time the planner opens. All amounts are editable placeholders. */
export const DEFAULT_BUDGET: BudgetItem[] = [
  { id: "b1", group: "income", name: "Salary (take-home)", planned: 4200, actual: null },
  { id: "b2", group: "income", name: "Other income", planned: 300, actual: null },
  { id: "b3", group: "housing", name: "Rent or mortgage", planned: 1250, actual: null },
  { id: "b4", group: "housing", name: "Maintenance and repairs", planned: 100, actual: null },
  { id: "b5", group: "food", name: "Groceries", planned: 500, actual: null },
  { id: "b6", group: "food", name: "Eating out", planned: 150, actual: null },
  { id: "b7", group: "transport", name: "Fuel", planned: 180, actual: null },
  { id: "b8", group: "transport", name: "Vehicle insurance", planned: 90, actual: null },
  { id: "b9", group: "utilities", name: "Electricity", planned: 120, actual: null },
  { id: "b10", group: "utilities", name: "Internet and mobile phone", planned: 80, actual: null },
  { id: "b11", group: "health", name: "Health insurance", planned: 150, actual: null },
  { id: "b12", group: "debt", name: "Loan EMI", planned: 200, actual: null },
  { id: "b13", group: "savings", name: "Emergency fund", planned: 300, actual: null },
  { id: "b14", group: "savings", name: "Investments or SIP", planned: 600, actual: null },
  { id: "b15", group: "other", name: "Entertainment", planned: 120, actual: null },
  { id: "b16", group: "other", name: "Shopping and personal care", planned: 150, actual: null },
  { id: "b17", group: "other", name: "Subscriptions", planned: 40, actual: null },
];

export interface Totals {
  planned: number;
  actual: number;
}

export interface BudgetSummary {
  byGroup: Record<BudgetGroup, Totals>;
  income: Totals;
  expenses: Totals;
  savings: Totals;
  /** Income minus expenses minus savings. Positive means money not yet assigned. */
  left: Totals;
  /** Planned savings as a percent of planned income, or null without income. */
  savingsRatePct: number | null;
  /** True when at least one actual amount was entered. */
  hasActual: boolean;
}

const num0 = (n: number | null | undefined): number => (typeof n === "number" && Number.isFinite(n) ? n : 0);

export function summarizeBudget(items: BudgetItem[]): BudgetSummary {
  const byGroup = Object.fromEntries(BUDGET_GROUPS.map((g) => [g.key, { planned: 0, actual: 0 }])) as Record<BudgetGroup, Totals>;
  for (const it of items) {
    const t = byGroup[it.group] ?? byGroup.other;
    t.planned += num0(it.planned);
    t.actual += num0(it.actual);
  }
  const sum = (kind: BudgetKind): Totals =>
    BUDGET_GROUPS.filter((g) => g.kind === kind).reduce((s, g) => ({ planned: s.planned + byGroup[g.key].planned, actual: s.actual + byGroup[g.key].actual }), { planned: 0, actual: 0 });
  const income = sum("income");
  const expenses = sum("expense");
  const savings = sum("savings");
  return {
    byGroup,
    income,
    expenses,
    savings,
    left: { planned: income.planned - expenses.planned - savings.planned, actual: income.actual - expenses.actual - savings.actual },
    savingsRatePct: income.planned > 0 ? (savings.planned / income.planned) * 100 : null,
    hasActual: items.some((i) => i.actual !== null && Number.isFinite(i.actual)),
  };
}

export interface BudgetCheck {
  id: string;
  tone: "good" | "warn" | "info";
  text: string;
}

/** Plain-language checks on the planned budget. Percentages are of planned income. */
export function budgetChecks(s: BudgetSummary, money: (n: number) => string): BudgetCheck[] {
  const checks: BudgetCheck[] = [];
  const inc = s.income.planned;
  if (inc <= 0) {
    return [{ id: "income", tone: "info", text: "Add your monthly income to see how much of it each category takes." }];
  }
  const left = s.left.planned;
  if (Math.abs(left) < 0.005) checks.push({ id: "left", tone: "good", text: "Every unit of income has a job: planned spending and savings equal your income." });
  else if (left < 0) checks.push({ id: "left", tone: "warn", text: `Planned spending and savings are ${money(-left)} more than your income. Trim a category or raise income.` });
  else checks.push({ id: "left", tone: "info", text: `${money(left)} of income is not assigned yet. Consider adding it to savings, debt payments or a buffer.` });

  const rate = Math.round((s.savingsRatePct ?? 0) * 100) / 100;
  checks.push(
    rate >= 20
      ? { id: "savings", tone: "good", text: `You plan to save ${rate.toFixed(0)}% of income, which meets the common 20% guideline.` }
      : { id: "savings", tone: "warn", text: `You plan to save ${rate.toFixed(0)}% of income. A common guideline is 20% or more.` },
  );
  const housing = Math.round((s.byGroup.housing.planned / inc) * 10000) / 100;
  if (s.byGroup.housing.planned > 0) {
    checks.push(
      housing <= 30
        ? { id: "housing", tone: "good", text: `Housing takes ${housing.toFixed(0)}% of income, within the common 30% guideline.` }
        : { id: "housing", tone: "warn", text: `Housing takes ${housing.toFixed(0)}% of income. Around 30% or less is a common guideline.` },
    );
  }
  if (s.byGroup.debt.planned > 0) {
    const debt = (s.byGroup.debt.planned / inc) * 100;
    checks.push({ id: "debt", tone: debt > 20 ? "warn" : "info", text: `Debt payments take ${debt.toFixed(0)}% of income${debt > 20 ? ", which leaves little room for other goals" : ""}.` });
  }
  return checks;
}

export interface Rule503020 {
  needsPct: number;
  otherPct: number;
  savingsPct: number;
}

/** Needs, other spending and savings as a percent of planned income, for the 50/30/20 rule of thumb. */
export function rule503020(s: BudgetSummary): Rule503020 | null {
  if (s.income.planned <= 0) return null;
  const needs = NEEDS_GROUPS.reduce((t, g) => t + s.byGroup[g].planned, 0);
  return {
    needsPct: (needs / s.income.planned) * 100,
    otherPct: (s.byGroup.other.planned / s.income.planned) * 100,
    savingsPct: (s.savings.planned / s.income.planned) * 100,
  };
}

/** Which budget group an expense category belongs to when comparing spending with the budget. */
export function budgetGroupForCategory(category: string): BudgetGroup {
  switch (category) {
    case "Housing":
      return "housing";
    case "Food":
      return "food";
    case "Transport":
      return "transport";
    case "Utilities & bills":
      return "utilities";
    case "Health & insurance":
      return "health";
    case "Debt payments":
      return "debt";
    default:
      return "other";
  }
}

export function budgetToCsvRows(items: BudgetItem[]): (string | number | null)[][] {
  return [
    ["Category", "Item", "Planned", "Actual"],
    ...items.map((i) => [BUDGET_GROUP_BY_KEY[i.group]?.label ?? i.group, i.name, i.planned, i.actual]),
  ];
}

function groupFromText(text: string): BudgetGroup {
  const t = text.trim().toLowerCase();
  const hit = BUDGET_GROUPS.find((g) => g.key === t || g.label.toLowerCase() === t || t.startsWith(g.label.toLowerCase().split(" ")[0]));
  return hit ? hit.key : "other";
}

function numberFromText(text: string | undefined): number | null {
  if (text === undefined) return null;
  const cleaned = text.replace(/[^0-9.\-]/g, "");
  if (cleaned === "" || cleaned === "-" || cleaned === ".") return null;
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : null;
}

/**
 * Budget items from CSV rows with a header (Category, Item, Planned, Actual; "Group", "Name" and "Budget" also work).
 * Throws an Error with a user-facing message for unusable files.
 */
export function rowsToBudget(rows: string[][], newId: () => string): BudgetItem[] {
  if (rows.length < 2) throw new Error("The CSV needs a header row and at least one data row.");
  const header = rows[0].map((h) => h.trim().toLowerCase());
  const find = (...names: string[]) => header.findIndex((h) => names.includes(h));
  const gi = find("category", "group");
  const ni = find("item", "name", "description");
  const pi = find("planned", "budget", "amount");
  const ai = find("actual", "spent");
  if (ni < 0 || pi < 0) throw new Error("Use these CSV headers: Category, Item, Planned, Actual.");
  return rows
    .slice(1)
    .filter((r) => (r[ni] ?? "").trim() !== "" || numberFromText(r[pi]) !== null)
    .map((r) => ({
      id: newId(),
      group: gi >= 0 ? groupFromText(r[gi] ?? "") : "other",
      name: (r[ni] ?? "").trim(),
      planned: numberFromText(r[pi]),
      actual: ai >= 0 ? numberFromText(r[ai]) : null,
    }));
}

/** Accepts a parsed JSON backup (array or { budget: [...] }) and returns clean items, or null when it is not a budget. */
export function normalizeBudget(raw: unknown): BudgetItem[] | null {
  const list = Array.isArray(raw) ? raw : raw && typeof raw === "object" && Array.isArray((raw as { budget?: unknown }).budget) ? (raw as { budget: unknown[] }).budget : null;
  if (!list) return null;
  const out: BudgetItem[] = [];
  for (const x of list) {
    if (!x || typeof x !== "object") continue;
    const o = x as Record<string, unknown>;
    const group = typeof o.group === "string" && o.group in BUDGET_GROUP_BY_KEY ? (o.group as BudgetGroup) : "other";
    out.push({
      id: typeof o.id === "string" && o.id ? o.id : `i${out.length + 1}`,
      group,
      name: typeof o.name === "string" ? o.name : "",
      planned: typeof o.planned === "number" && Number.isFinite(o.planned) ? o.planned : null,
      actual: typeof o.actual === "number" && Number.isFinite(o.actual) ? o.actual : null,
    });
  }
  return out;
}

/* ------------------------------------------------------------------ */
/* Expenses                                                            */
/* ------------------------------------------------------------------ */

export const EXPENSE_CATEGORIES = [
  "Housing",
  "Food",
  "Transport",
  "Utilities & bills",
  "Health & insurance",
  "Debt payments",
  "Shopping & personal",
  "Entertainment",
  "Education",
  "Travel",
  "Gifts & donations",
  "Other expenses",
];

export interface ExpenseEntry {
  id: string;
  /** ISO date yyyy-mm-dd. */
  date: string;
  amount: number;
  category: string;
  note: string;
}

export interface ExpenseFilter {
  /** "yyyy-mm", or "" / undefined for all time. */
  month?: string;
  category?: string;
  query?: string;
}

export function filterExpenses(entries: ExpenseEntry[], f: ExpenseFilter): ExpenseEntry[] {
  const q = (f.query ?? "").trim().toLowerCase();
  return entries.filter((e) => {
    if (f.month && monthKey(e.date) !== f.month) return false;
    if (f.category && f.category !== "all" && e.category !== f.category) return false;
    if (q && !`${e.note} ${e.category}`.toLowerCase().includes(q)) return false;
    return true;
  });
}

/** Newest date first; entries on the same date keep the order they were added in (latest first). */
export function sortExpenses(entries: ExpenseEntry[]): ExpenseEntry[] {
  return entries
    .map((e, i) => ({ e, i }))
    .sort((a, b) => (a.e.date < b.e.date ? 1 : a.e.date > b.e.date ? -1 : b.i - a.i))
    .map((x) => x.e);
}

export const sumAmounts = (entries: ExpenseEntry[]): number => entries.reduce((s, e) => s + e.amount, 0);

export interface CategoryTotal {
  category: string;
  total: number;
  count: number;
}

export function categoryTotals(entries: ExpenseEntry[]): CategoryTotal[] {
  const map = new Map<string, CategoryTotal>();
  for (const e of entries) {
    const cur = map.get(e.category) ?? { category: e.category, total: 0, count: 0 };
    cur.total += e.amount;
    cur.count += 1;
    map.set(e.category, cur);
  }
  return [...map.values()].sort((a, b) => b.total - a.total || a.category.localeCompare(b.category));
}

export interface MonthTotal {
  month: string;
  total: number;
  count: number;
  topCategory: string;
}

/** One row per month that has entries, oldest first. */
export function monthTotals(entries: ExpenseEntry[]): MonthTotal[] {
  const groups = new Map<string, ExpenseEntry[]>();
  for (const e of entries) {
    const k = monthKey(e.date);
    if (!k) continue;
    const list = groups.get(k);
    if (list) list.push(e);
    else groups.set(k, [e]);
  }
  return [...groups.entries()]
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
    .map(([month, list]) => ({ month, total: sumAmounts(list), count: list.length, topCategory: categoryTotals(list)[0]?.category ?? "—" }));
}

/** Spending per day of `month` (index 0 is day 1). */
export function dailyTotals(entries: ExpenseEntry[], month: string): number[] {
  const out = new Array<number>(daysInMonthKey(month)).fill(0);
  for (const e of entries) {
    if (monthKey(e.date) !== month) continue;
    const d = Number(e.date.slice(8, 10));
    if (d >= 1 && d <= out.length) out[d - 1] += e.amount;
  }
  return out;
}

/** Totals for the `count` months ending at `endMonth`, including months without spending. */
export function lastMonths(entries: ExpenseEntry[], endMonth: string, count: number): { month: string; total: number }[] {
  const totals = new Map(monthTotals(entries).map((m) => [m.month, m.total]));
  const out: { month: string; total: number }[] = [];
  for (let k = count - 1; k >= 0; k--) {
    const month = shiftMonthKey(endMonth, -k);
    out.push({ month, total: totals.get(month) ?? 0 });
  }
  return out;
}

export interface MonthSummary {
  total: number;
  count: number;
  /** Total divided by `elapsedDays` (or the days of the month). */
  perDay: number;
  top: CategoryTotal | null;
  biggest: ExpenseEntry | null;
  prevTotal: number;
  /** Change versus the previous month in percent, or null when the previous month has no spending. */
  changePct: number | null;
}

/** `elapsedDays` is how many days of the month have passed (the day of the month for the current month). */
export function summarizeMonth(entries: ExpenseEntry[], month: string, elapsedDays?: number): MonthSummary {
  const list = entries.filter((e) => monthKey(e.date) === month);
  const prev = entries.filter((e) => monthKey(e.date) === shiftMonthKey(month, -1));
  const total = sumAmounts(list);
  const prevTotal = sumAmounts(prev);
  const days = Math.max(1, Math.min(elapsedDays ?? daysInMonthKey(month), daysInMonthKey(month)));
  return {
    total,
    count: list.length,
    perDay: total / days,
    top: categoryTotals(list)[0] ?? null,
    biggest: list.reduce<ExpenseEntry | null>((b, e) => (b === null || e.amount > b.amount ? e : b), null),
    prevTotal,
    changePct: prevTotal > 0 ? ((total - prevTotal) / prevTotal) * 100 : null,
  };
}

export function expensesToCsvRows(entries: ExpenseEntry[]): (string | number)[][] {
  return [["Date", "Category", "Note", "Amount"], ...sortExpenses(entries).map((e) => [e.date, e.category, e.note, e.amount])];
}

/** Dates like 2026-10-05, 05/10/2026 are not guessed: only ISO dates are accepted. */
export function rowsToExpenses(rows: string[][], newId: () => string): { entries: ExpenseEntry[]; skipped: number } {
  if (rows.length < 2) throw new Error("The CSV needs a header row and at least one data row.");
  const header = rows[0].map((h) => h.trim().toLowerCase());
  const find = (...names: string[]) => header.findIndex((h) => names.includes(h));
  const di = find("date");
  const ai = find("amount", "cost", "price", "spent");
  const ci = find("category");
  const ni = find("note", "description", "notes", "item", "merchant");
  if (di < 0 || ai < 0) throw new Error("Use these CSV headers: Date, Category, Note, Amount. Dates must look like 2026-10-05.");
  const entries: ExpenseEntry[] = [];
  let skipped = 0;
  for (const r of rows.slice(1)) {
    const date = (r[di] ?? "").trim();
    const amount = numberFromText(r[ai]);
    if (!parseIsoDate(date) || amount === null || amount <= 0) {
      skipped++;
      continue;
    }
    entries.push({ id: newId(), date, amount, category: ((ci >= 0 ? r[ci] : "") ?? "").trim() || "Other expenses", note: ((ni >= 0 ? r[ni] : "") ?? "").trim() });
  }
  return { entries, skipped };
}

/** Accepts a parsed JSON backup (array or { expenses: [...] }) and returns clean entries, or null when it is not one. */
export function normalizeExpenses(raw: unknown): ExpenseEntry[] | null {
  const list = Array.isArray(raw) ? raw : raw && typeof raw === "object" && Array.isArray((raw as { expenses?: unknown }).expenses) ? (raw as { expenses: unknown[] }).expenses : null;
  if (!list) return null;
  const out: ExpenseEntry[] = [];
  for (const x of list) {
    if (!x || typeof x !== "object") continue;
    const o = x as Record<string, unknown>;
    if (typeof o.date !== "string" || !parseIsoDate(o.date) || typeof o.amount !== "number" || !Number.isFinite(o.amount) || o.amount <= 0) continue;
    out.push({
      id: typeof o.id === "string" && o.id ? o.id : `e${out.length + 1}`,
      date: o.date,
      amount: o.amount,
      category: typeof o.category === "string" && o.category ? o.category : "Other expenses",
      note: typeof o.note === "string" ? o.note : "",
    });
  }
  return out;
}
