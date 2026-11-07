import { test } from "node:test";
import assert from "node:assert/strict";
import { CROPS, cropById, cropLabel, cropOptions, cycleDays, populationPerHa, requireCrop } from "./crops";

test("crop ids are unique and the list is sorted by name", () => {
  const ids = CROPS.map((c) => c.id);
  assert.equal(new Set(ids).size, ids.length);
  const names = CROPS.map((c) => c.name);
  assert.deepEqual(names, [...names].sort((a, b) => a.localeCompare(b)));
  assert.ok(CROPS.length >= 35);
});

test("every crop has coherent timing, Kc and water parameters", () => {
  for (const c of CROPS) {
    const where = c.id;
    assert.ok(c.stages.every((d) => Number.isInteger(d) && d > 0), `${where} stages`);
    const total = cycleDays(c);
    assert.ok(total >= c.days[0] && total <= c.days[1], `${where}: cycle ${total} must sit inside ${c.days.join("-")}`);
    assert.ok(c.days[0] <= c.days[1], `${where} days`);
    assert.ok(c.kc.every((k) => k >= 0.15 && k <= 1.3), `${where} kc`);
    assert.ok(c.kc[1] >= c.kc[0], `${where}: mid-season Kc should not be below the initial Kc`);
    assert.ok(c.rootDepth >= 0.3 && c.rootDepth <= 2, `${where} root depth`);
    assert.ok(c.depletion > 0.1 && c.depletion < 0.8, `${where} depletion`);
    assert.ok(c.seasons.length > 0, `${where} seasons`);
    assert.ok(c.windows.length > 0, `${where} windows`);
    for (const win of c.windows) {
      assert.ok(c.seasons.includes(win.season), `${where}: window season ${win.season} not in seasons`);
      for (const [m, d] of [win.from, win.to]) {
        assert.ok(m >= 1 && m <= 12 && d >= 1 && d <= 31, `${where} window date`);
      }
    }
  }
});

test("yields, nutrient doses and splits are sensible", () => {
  for (const c of CROPS) {
    const [lo, avg, hi] = c.yieldQ;
    assert.ok(lo > 0 && lo <= avg && avg <= hi, `${c.id} yield order`);
    assert.ok(c.npk.every((n) => n >= 0), `${c.id} npk`);
    if (c.id !== "green-manure") assert.ok(c.npk[0] > 0 && c.npk[1] > 0, `${c.id} should have N and P`);
    const total = c.nSplit.reduce((s, x) => s + x, 0);
    assert.ok(Math.abs(total - 1) < 1e-9, `${c.id} nSplit sums to ${total}`);
    assert.equal(c.nDays.length, c.nSplit.length - 1, `${c.id} nDays`);
  }
});

test("seed rate agrees with spacing, seed weight and germination within a sensible band", () => {
  for (const c of CROPS) {
    assert.ok(c.germination > 0 && c.germination <= 100 && c.purity > 0 && c.purity <= 100 && c.establishment > 0 && c.establishment <= 100, c.id);
    const pop = populationPerHa(c);
    if (!c.seedable || pop === null) continue;
    const seeds = pop / ((c.germination / 100) * (c.establishment / 100));
    const kg = (seeds * c.tsw) / 1_000_000;
    const ratio = kg / c.seedRate;
    assert.ok(ratio > 0.2 && ratio < 1.6, `${c.id}: population-based ${kg.toFixed(2)} kg/ha vs recommended ${c.seedRate} (ratio ${ratio.toFixed(2)})`);
  }
});

test("population from spacing", () => {
  const wheat = requireCrop("wheat");
  assert.ok(Math.abs((populationPerHa(wheat) as number) - 2_020_202) < 5);
  const maize = requireCrop("maize");
  assert.ok(Math.abs((populationPerHa(maize) as number) - 66_667) < 1);
  assert.equal(populationPerHa(requireCrop("berseem")), null);
  const banana = requireCrop("banana");
  assert.ok(Math.abs((populationPerHa(banana) as number) - 3086) < 1);
});

test("lookups and labels", () => {
  assert.equal(cropById("rice")?.flooded, true);
  assert.equal(cropById("nope"), undefined);
  assert.throws(() => requireCrop("nope"));
  assert.match(cropLabel(requireCrop("wheat")), /Gehun/);
  const options = cropOptions((c) => c.group === "Pulse");
  assert.ok(options.length >= 5 && options.every((o) => typeof o.label === "string"));
});
