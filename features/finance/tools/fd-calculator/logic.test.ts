import { test } from "node:test";
import assert from "node:assert/strict";
import { annualYieldPct, fdMaturity, fdPayout, fdRows, formatIsoDate, maturityDate, tenureYears } from "./logic";

const close = (a: number, b: number, tol = 0.01) => assert.ok(Math.abs(a - b) <= tol, `${a} vs ${b}`);

test("₹1,00,000 at 7% for 5 years under each compounding option", () => {
  close(fdMaturity(100_000, 7, 5, 4), 141_477.82);
  close(fdMaturity(100_000, 7, 5, 1), 140_255.17);
  close(fdMaturity(100_000, 7, 5, 12), 141_762.53);
  close(fdMaturity(100_000, 7, 5, 2), 141_059.88);
  close(fdMaturity(100_000, 7, 5, 0), 135_000);
});

test("a partial last period earns simple interest", () => {
  close(fdMaturity(100_000, 7, tenureYears(90, "days"), 4), 101_726.03);
  close(fdMaturity(100_000, 7, 13 / 12, 4), 107_811.15);
  close(fdMaturity(100_000, 7, 2.5, 4), 118_944.45);
});

test("payout FDs pay simple interest each period", () => {
  close(fdPayout(100_000, 7, 12), 583.33);
  close(fdPayout(100_000, 7, 4), 1750);
  close(fdPayout(100_000, 7, 1), 7000);
});

test("annual yield is the effective rate for whole years", () => {
  close(annualYieldPct(100_000, fdMaturity(100_000, 7, 5, 4), 5), 7.1859, 0.001);
  close(annualYieldPct(100_000, fdMaturity(100_000, 7, 5, 1), 5), 7, 1e-9);
  assert.equal(annualYieldPct(0, 10, 5), 0);
});

test("rows add up to the maturity value", () => {
  const rows = fdRows(100_000, 7, 5, 4, 1, false);
  assert.equal(rows.length, 5);
  close(rows[4].balance, 141_477.82);
  close(rows.reduce((s, r) => s + r.interest, 0), 41_477.82);
  const partial = fdRows(100_000, 7, 2.5, 4, 1, false);
  assert.equal(partial.length, 3);
  close(partial[2].at, 2.5, 1e-9);
  close(partial[2].balance, 118_944.45);
  const quarterly = fdRows(100_000, 7, 1, 4, 0.25, false);
  assert.equal(quarterly.length, 4);
  close(quarterly[0].interest, 1750);
  const paid = fdRows(100_000, 7, 3, 12, 1, true);
  assert.equal(paid.length, 3);
  assert.equal(paid[2].balance, 100_000);
  close(paid[2].total, 21_000);
});

test("tenure in years, months and days", () => {
  assert.equal(tenureYears(5, "years"), 5);
  assert.equal(tenureYears(18, "months"), 1.5);
  close(tenureYears(365, "days"), 1, 1e-12);
});

test("maturity dates", () => {
  assert.equal(maturityDate("2026-10-05", 5, "years"), "2031-10-05");
  assert.equal(maturityDate("2026-10-05", 18, "months"), "2028-04-05");
  assert.equal(maturityDate("2026-10-05", 90, "days"), "2027-01-03");
  assert.equal(maturityDate("2026-01-31", 1, "months"), "2026-02-28");
  assert.equal(maturityDate("2028-01-31", 1, "months"), "2028-02-29");
  assert.equal(maturityDate("", 1, "years"), null);
  assert.equal(formatIsoDate("2031-10-05"), "5 Oct 2031");
  assert.equal(formatIsoDate("junk"), "—");
});
