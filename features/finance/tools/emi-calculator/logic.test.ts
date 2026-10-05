import { test } from "node:test";
import assert from "node:assert/strict";
import { amortization, byYear, emi } from "./logic";

test("EMI matches the standard formula", () => {
  // ₹10,00,000 at 8.5% for 20 years -> ₹8,678.23
  assert.equal(Math.round(emi(1_000_000, 8.5, 240) * 100) / 100, 8678.23);
});

test("zero interest splits the principal evenly", () => {
  assert.equal(emi(12_000, 0, 12), 1000);
});

test("schedule pays the loan off exactly", () => {
  const rows = amortization(500_000, 10, 60);
  assert.equal(rows.length, 60);
  assert.equal(rows[59].balance, 0);
  const paid = rows.reduce((s, r) => s + r.principal, 0);
  assert.ok(Math.abs(paid - 500_000) < 0.01);
});

test("yearly totals add up", () => {
  const years = byYear(amortization(120_000, 12, 24));
  assert.equal(years.length, 2);
  assert.ok(Math.abs(years[0].principal + years[1].principal - 120_000) < 0.01);
});
