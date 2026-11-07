import { test } from "node:test";
import assert from "node:assert/strict";
import { labourCost, lineTotal, materialCost, renovationTotals, type RenovationRow, type RenovationSettings } from "./logic";

const close = (a: number | null, b: number, tol = 1e-6) => assert.ok(a !== null && Math.abs(a - b) <= tol, `${a} is not within ${tol} of ${b}`);

const rows: RenovationRow[] = [
  { category: "Painting", qty: 1000, materialRate: 18, labourRate: 17 },
  { category: "Flooring", qty: 1000, materialRate: 85, labourRate: 35 },
  { category: "Kitchen", qty: 1, materialRate: 110_000, labourRate: 30_000 },
  { category: "Painting", qty: 200, materialRate: 10, labourRate: 5 },
];

const settings: RenovationSettings = { areaSqft: 1000, contractorPct: 0, contingencyPct: 10, taxPct: 0, budget: null };

test("line costs are quantity times rate", () => {
  assert.equal(materialCost(rows[0]), 18_000);
  assert.equal(labourCost(rows[0]), 17_000);
  assert.equal(lineTotal(rows[1]), 120_000);
  assert.equal(lineTotal(rows[2]), 140_000);
});

test("empty and invalid cells count as zero", () => {
  assert.equal(lineTotal({ qty: null, materialRate: 10, labourRate: 5 }), 0);
  assert.equal(lineTotal({ qty: "", materialRate: "abc", labourRate: undefined }), 0);
  assert.equal(lineTotal({ qty: "1,000", materialRate: "2", labourRate: 3 }), 5_000);
  assert.equal(lineTotal({ qty: Number.NaN, materialRate: 1, labourRate: 1 }), 0);
});

test("totals with contingency", () => {
  const t = renovationTotals(rows, settings);
  close(t.material, 18_000 + 85_000 + 110_000 + 2_000);
  close(t.labour, 17_000 + 35_000 + 30_000 + 1_000);
  close(t.work, 298_000);
  close(t.contingency, 29_800);
  close(t.grandTotal, 327_800);
  close(t.perSqft, 327.8);
  assert.equal(t.budgetLeft, null);
  assert.equal(t.budgetUsedPct, null);
});

test("contractor fee, contingency and tax stack in order", () => {
  const t = renovationTotals(rows, { ...settings, contractorPct: 10, contingencyPct: 10, taxPct: 18 });
  close(t.contractorFee, 29_800);
  close(t.contingency, 29_800);
  close(t.tax, (298_000 + 29_800 + 29_800) * 0.18);
  close(t.grandTotal, 357_600 + 357_600 * 0.18);
});

test("categories are grouped and sorted by size", () => {
  const t = renovationTotals(rows, settings);
  assert.deepEqual(t.byCategory.map((c) => c.category), ["Kitchen", "Flooring", "Painting"]);
  close(t.byCategory[2].total, 35_000 + 3_000);
  const blank = renovationTotals([{ category: "", qty: 1, materialRate: 100, labourRate: 0 }], settings);
  assert.equal(blank.byCategory[0].category, "Other");
});

test("budget comparison", () => {
  const under = renovationTotals(rows, { ...settings, budget: 400_000 });
  close(under.budgetLeft, 72_200);
  close(under.budgetUsedPct, (327_800 / 400_000) * 100);
  const over = renovationTotals(rows, { ...settings, budget: 300_000 });
  assert.ok((over.budgetLeft ?? 0) < 0);
  assert.equal(renovationTotals(rows, { ...settings, budget: 0 }).budgetLeft, null);
});

test("no rows gives zeros without NaN", () => {
  const t = renovationTotals([], { ...settings, areaSqft: null });
  assert.equal(t.grandTotal, 0);
  assert.equal(t.perSqft, null);
  assert.deepEqual(t.byCategory, []);
});
