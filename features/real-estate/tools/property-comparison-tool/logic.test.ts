import { test } from "node:test";
import assert from "node:assert/strict";
import { DEFAULT_WEIGHTS, propertyMetrics, rankProperties, toNumberOrNull, type RawRow } from "./logic";

const close = (a: number | null, b: number, tol = 1e-9) => assert.ok(a !== null && Math.abs(a - b) <= tol, `${a} is not within ${tol} of ${b}`);

const a: RawRow = { price: 8_500_000, area: 1_100, rent: 26_000, growth: 6, locScore: 8 };
const b: RawRow = { price: 11_200_000, area: 1_450, rent: 31_000, growth: 5, locScore: 7 };
const c: RawRow = { price: 15_500_000, area: 2_100, rent: 38_000, growth: 7, locScore: 6 };

test("number parsing", () => {
  assert.equal(toNumberOrNull(5), 5);
  assert.equal(toNumberOrNull("1,250"), 1_250);
  assert.equal(toNumberOrNull(""), null);
  assert.equal(toNumberOrNull(null), null);
  assert.equal(toNumberOrNull("abc"), null);
  assert.equal(toNumberOrNull(Number.NaN), null);
});

test("price per sq ft, gross yield and total return", () => {
  const m = propertyMetrics(a);
  close(m.pricePerSqft, 8_500_000 / 1_100);
  close(m.grossYieldPct, (26_000 * 12 / 8_500_000) * 100);
  close(m.totalReturnPct, (26_000 * 12 / 8_500_000) * 100 + 6);
  assert.equal(m.locationScore, 8);
});

test("missing cells give null instead of NaN", () => {
  const m = propertyMetrics({ price: 5_000_000, area: null, rent: "", growth: null, locScore: null });
  assert.equal(m.pricePerSqft, null);
  assert.equal(m.grossYieldPct, null);
  assert.equal(m.totalReturnPct, null);
  assert.equal(m.locationScore, null);
  const growthOnly = propertyMetrics({ price: 5_000_000, area: 1_000, growth: 4 });
  assert.equal(growthOnly.totalReturnPct, 4);
  assert.equal(propertyMetrics({ price: 0, area: 100, rent: 100 }).pricePerSqft, null);
});

test("location scores are limited to 1 to 10", () => {
  assert.equal(propertyMetrics({ locScore: 15 }).locationScore, 10);
  assert.equal(propertyMetrics({ locScore: -3 }).locationScore, 1);
});

const rows = [
  { id: "a", name: "A", raw: a },
  { id: "b", name: "B", raw: b },
  { id: "c", name: "C", raw: c },
];

test("ranking uses each criterion across the list", () => {
  // Price per sq ft: C 7,381 < B 7,724 < A 7,727. Total return: C 9.9% > A 9.7% > B 8.3%. Location: A 8 > B 7 > C 6.
  const ranked = rankProperties(rows, DEFAULT_WEIGHTS);
  assert.equal(ranked.length, 3);
  assert.deepEqual(ranked.map((r) => r.id), ["c", "a", "b"]);
  assert.deepEqual(ranked.map((r) => r.rank), [1, 2, 3]);
  close(ranked[0].score, 70, 0.01);
  close(ranked[1].score, 55, 0.2);
  close(ranked[2].score, 15.4, 0.1);
  for (const r of ranked) assert.ok(r.score >= 0 && r.score <= 100);
});

test("weights change the winner", () => {
  const priceOnly = rankProperties(rows, { price: 100, returns: 0, location: 0 });
  assert.equal(priceOnly[0].id, "c");
  assert.equal(priceOnly[priceOnly.length - 1].id, "a");
  const returnsOnly = rankProperties(rows, { price: 0, returns: 100, location: 0 });
  assert.equal(returnsOnly[0].id, "c");
  assert.equal(returnsOnly[returnsOnly.length - 1].id, "b");
  const locationOnly = rankProperties(rows, { price: 0, returns: 0, location: 100 });
  assert.equal(locationOnly[0].id, "a");
  assert.equal(locationOnly[locationOnly.length - 1].id, "c");
});

test("price score is 1 for the cheapest and 0 for the dearest", () => {
  const ranked = rankProperties(rows, { price: 100, returns: 0, location: 0 });
  const byId = Object.fromEntries(ranked.map((r) => [r.id, r]));
  assert.equal(byId.c.priceScore, 1);
  assert.equal(byId.a.priceScore, 0);
  close(byId.c.score, 100);
  close(byId.a.score, 0);
});

test("a criterion with no spread is left out of the average", () => {
  const same = [
    { id: "x", name: "X", raw: { price: 5_000_000, area: 1_000, locScore: 7 } },
    { id: "y", name: "Y", raw: { price: 6_000_000, area: 1_000, locScore: 7 } },
  ];
  const ranked = rankProperties(same, DEFAULT_WEIGHTS);
  const x = ranked.find((r) => r.id === "x");
  const y = ranked.find((r) => r.id === "y");
  assert.equal(x?.locationScore, null);
  assert.equal(x?.returnScore, null);
  close(x?.score ?? null, 100);
  close(y?.score ?? null, 0);
});

test("identical properties tie at rank 1", () => {
  const twins = [
    { id: "x", name: "X", raw: { price: 5_000_000, area: 1_000 } },
    { id: "y", name: "Y", raw: { price: 5_000_000, area: 1_000 } },
  ];
  const ranked = rankProperties(twins, DEFAULT_WEIGHTS);
  assert.deepEqual(ranked.map((r) => r.rank), [1, 1]);
});

test("fewer than two usable properties give no ranking", () => {
  assert.deepEqual(rankProperties(rows.slice(0, 1), DEFAULT_WEIGHTS), []);
  assert.deepEqual(rankProperties([rows[0], { id: "z", name: "Z", raw: { price: 100 } }], DEFAULT_WEIGHTS), []);
  assert.deepEqual(rankProperties(rows, { price: 0, returns: 0, location: 0 }), []);
});
