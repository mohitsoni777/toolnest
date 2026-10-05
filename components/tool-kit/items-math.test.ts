import { test } from "node:test";
import assert from "node:assert/strict";
import { computeTotals, gstSplit } from "./items-math";

test("totals with discount and tax", () => {
  const t = computeTotals([
    { id: "a", description: "Design", qty: 2, rate: 1500, discount: 10, tax: 18 },
    { id: "b", description: "Hosting", qty: 1, rate: 999.99, tax: 0 },
  ]);
  assert.equal(t.subtotal, 3999.99);
  assert.equal(t.discount, 300);
  assert.equal(t.taxable, 3699.99);
  assert.equal(t.tax, 486);
  assert.equal(t.total, 4185.99);
});

test("GST splits evenly and keeps the total", () => {
  assert.deepEqual(gstSplit(486, false), [{ label: "CGST", value: 243 }, { label: "SGST", value: 243 }]);
  const odd = gstSplit(10.01, false);
  assert.equal(odd[0].value + odd[1].value, 10.01);
  assert.deepEqual(gstSplit(486, true), [{ label: "IGST", value: 486 }]);
});
