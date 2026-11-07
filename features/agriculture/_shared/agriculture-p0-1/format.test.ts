import { test } from "node:test";
import assert from "node:assert/strict";
import { clamp, fmt, fmtCeil, fmtInt, fmtPct, fmtSig, fmtSmart, round, sum } from "./format";

test("fmt groups digits, trims zeros and survives bad numbers", () => {
  assert.equal(fmt(1234.5), "1,234.5");
  assert.equal(fmt(1234.5678, 2), "1,234.57");
  assert.equal(fmt(2, 2, 2), "2.00");
  assert.equal(fmt(Number.NaN), "—");
  assert.equal(fmt(Number.POSITIVE_INFINITY), "—");
  assert.equal(fmt(-0.0000001, 2), "0");
});

test("fmtSmart keeps meaning at every size", () => {
  assert.equal(fmtSmart(1234567.8), "1,234,568");
  assert.equal(fmtSmart(9937.5), "9,937.5");
  assert.equal(fmtSmart(123.456), "123.5");
  assert.equal(fmtSmart(2.5204), "2.52");
  assert.equal(fmtSmart(0.0102), "0.0102");
  assert.equal(fmtSmart(0.5), "0.5");
  assert.equal(fmtSmart(0.0929), "0.0929");
  assert.equal(fmtSmart(0), "0");
});

test("rounding helpers", () => {
  assert.equal(fmtInt(2.5), "3");
  assert.equal(fmtCeil(2.000000001), "2");
  assert.equal(fmtCeil(2.2), "3");
  assert.equal(fmtPct(0.456, 1), "45.6%");
  assert.equal(clamp(5, 0, 3), 3);
  assert.equal(round(2.345, 2), 2.35);
  assert.equal(sum([1, 2, 3.5]), 6.5);
});

test("fmtSig gives a fixed number of significant digits", () => {
  assert.equal(fmtSig(0.4046856422), "0.404686");
  assert.equal(fmtSig(4046.8564224), "4,046.86");
  assert.equal(fmtSig(2.4710538147), "2.47105");
  assert.equal(fmtSig(10200), "10,200");
  assert.equal(fmtSig(0), "0");
  assert.equal(fmtSig(Number.NaN), "—");
  assert.equal(fmtSig(1234567.891), "1,234,570");
});
