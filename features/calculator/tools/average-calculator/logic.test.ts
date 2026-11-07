import { test } from "node:test";
import assert from "node:assert/strict";
import { clean, formatValue, parseNumberList, parseToken, parseWeightedPairs, simpleStats, weightedStats } from "./logic";

test("parses numbers separated by commas, spaces and new lines", () => {
  const r = parseNumberList("12, 15 18\n22;30");
  assert.ok(r.ok);
  if (r.ok) assert.deepEqual(r.items, [12, 15, 18, 22, 30]);
});

test("accepts negatives, decimals, percent signs, currency symbols and exponents", () => {
  assert.equal(parseToken("-3.5"), -3.5);
  assert.equal(parseToken(".5"), 0.5);
  assert.equal(parseToken("85%"), 85);
  assert.equal(parseToken("$40"), 40);
  assert.equal(parseToken("1e3"), 1000);
  assert.equal(parseToken("−2"), -2); // typographic minus
  assert.ok(Number.isNaN(parseToken("abc")));
  assert.ok(Number.isNaN(parseToken("1.2.3")));
  assert.ok(Number.isNaN(parseToken("")));
});

test("reports the first bad token and warns about thousands separators", () => {
  const bad = parseNumberList("1, 2, three");
  assert.equal(bad.ok, false);
  if (!bad.ok) assert.match(bad.error, /"three" is not a number/);
  const warn = parseNumberList("1,250 1,300");
  assert.ok(warn.ok);
  if (warn.ok) assert.equal(warn.warnings.length, 1);
  assert.equal(parseNumberList("   ").ok, false);
});

test("mean, sum, count, min, max and range", () => {
  // 12 + 15 + 18 + 22 + 30 = 97, and 97 / 5 = 19.4
  const s = simpleStats([12, 15, 18, 22, 30]);
  assert.equal(s.count, 5);
  assert.equal(s.sum, 97);
  assert.equal(s.mean, 19.4);
  assert.equal(s.min, 12);
  assert.equal(s.max, 30);
  assert.equal(s.range, 18);
});

test("floating point noise does not leak into sums and means", () => {
  const s = simpleStats([0.1, 0.2, 0.3]);
  assert.equal(s.sum, 0.6); // plain addition gives 0.6000000000000001
  assert.equal(s.mean, 0.2);
});

test("median handles odd and even counts", () => {
  assert.equal(simpleStats([3, 1, 2]).median, 2);
  assert.equal(simpleStats([4, 1, 3, 2]).median, 2.5);
  assert.equal(simpleStats([7]).median, 7);
});

test("mode lists every most-frequent value, or none when all differ", () => {
  assert.deepEqual(simpleStats([1, 2, 2, 3, 3, 4]).modes, [2, 3]);
  assert.equal(simpleStats([1, 2, 2, 3, 3, 4]).modeCount, 2);
  assert.deepEqual(simpleStats([5, 5, 5, 1]).modes, [5]);
  assert.deepEqual(simpleStats([1, 2, 3]).modes, []);
});

test("weighted average of grades", () => {
  // (85*30 + 92*20 + 78*50) / (30 + 20 + 50) = 8290 / 100 = 82.9
  const r = parseWeightedPairs("85, 30\n92, 20\n78, 50");
  assert.ok(r.ok);
  if (!r.ok) return;
  const w = weightedStats(r.items);
  assert.equal(w.totalWeight, 100);
  assert.equal(w.weightedSum, 8290);
  assert.equal(w.weightedMean, 82.9);
  assert.equal(w.simpleMean, 85); // (85 + 92 + 78) / 3 = 85
  assert.deepEqual(w.rows.map((x) => x.share), [30, 20, 50]);
  assert.deepEqual(w.rows.map((x) => x.product), [2550, 1840, 3900]);
});

test("weights do not have to add up to 100", () => {
  // Course credits: (3.7 * 4 + 3.0 * 3 + 4.0 * 2) / 9 = 31.8 / 9 = 3.5333...
  const w = weightedStats([
    { value: 3.7, weight: 4 },
    { value: 3.0, weight: 3 },
    { value: 4.0, weight: 2 },
  ]);
  assert.equal(w.totalWeight, 9);
  assert.equal(w.weightedSum, 31.8);
  assert.ok(Math.abs(w.weightedMean - 3.5333333333) < 1e-9);
});

test("weighted input errors name the line", () => {
  const one = parseWeightedPairs("85, 30\n92");
  assert.equal(one.ok, false);
  if (!one.ok) assert.match(one.error, /Line 2/);
  const neg = parseWeightedPairs("85, -1");
  assert.equal(neg.ok, false);
  if (!neg.ok) assert.match(neg.error, /negative/);
  const text = parseWeightedPairs("abc, 2");
  assert.equal(text.ok, false);
  if (!text.ok) assert.match(text.error, /Line 1: "abc"/);
  assert.equal(parseWeightedPairs("").ok, false);
  assert.throws(() => weightedStats([{ value: 5, weight: 0 }]), /add up to zero/);
});

test("clean and formatValue", () => {
  assert.equal(clean(0.1 + 0.2), 0.3);
  assert.equal(clean(0), 0);
  assert.equal(formatValue(19.4), "19.4");
  assert.equal(formatValue(1234567.891), "1,234,567.891");
  assert.equal(formatValue(1 / 3), "0.333333");
  assert.equal(formatValue(82.9, 2), "82.90");
  assert.equal(formatValue(0.00001234567), "0.0000123457");
  assert.equal(formatValue(Number.NaN), "—");
});
