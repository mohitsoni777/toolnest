import { test } from "node:test";
import assert from "node:assert/strict";
import { expectedStand, formatMass, populationFromSpacing, seedByPopulation, seedByRate, seedCount, seedsPerHill } from "./logic";

const near = (a: number, b: number, tol = 1e-6) => assert.ok(Math.abs(a - b) <= tol * Math.max(1, Math.abs(b)), `${a} vs ${b}`);

test("recommended rate scales with seed quality", () => {
  const same = seedByRate(100, 90, 98, 90, 98, 0);
  near(same.kgHa, 100);
  assert.equal(same.qualityFactor, 1);
  // germination falls from 90% to 75%: 20% more seed
  near(seedByRate(100, 90, 98, 75, 98, 0).kgHa, 120);
  // 10% extra allowance on top
  near(seedByRate(100, 90, 98, 75, 98, 10).kgHa, 132);
  assert.throws(() => seedByRate(100, 90, 98, 0, 98, 0), /Germination/);
  assert.throws(() => seedByRate(100, 90, 98, 90, 120, 0), /Purity/);
});

test("population method for wheat reproduces the usual 100 kg/ha", () => {
  const { plantsPerHa } = populationFromSpacing(22.5, 2.2, 1);
  near(plantsPerHa, 2_020_202, 1e-5);
  const r = seedByPopulation(plantsPerHa, 40, 90, 98, 90, 0);
  near(r.seedsPerHa, plantsPerHa / 0.81);
  near(r.pureKgHa, (plantsPerHa / 0.81) * 0.00004, 1e-9);
  assert.ok(r.kgHa > 99 && r.kgHa < 104, String(r.kgHa));
});

test("maize at 75 x 20 cm", () => {
  const { hillsPerHa, plantsPerHa } = populationFromSpacing(75, 20, 1);
  near(hillsPerHa, 66_666.67, 1e-6);
  assert.equal(plantsPerHa, hillsPerHa);
  assert.equal(seedsPerHill(1, 90, 90), 2);
  assert.equal(seedsPerHill(1, 100, 100), 1);
  assert.equal(seedsPerHill(2, 80, 90), 3);
  const r = seedByPopulation(plantsPerHa, 250, 90, 98, 90, 0);
  assert.ok(r.kgHa > 20 && r.kgHa < 22, String(r.kgHa));
});

test("expected stand and seed count", () => {
  // 100 kg of 98% pure wheat seed with 40 g per 1,000 seeds, 90% germination and 90% establishment
  near(expectedStand(100, 40, 90, 98, 90), (98 * 1_000_000) / 40 * 0.81, 1e-9);
  // 1 kg is 1,000 g; at 40 g per 1,000 seeds that is 25,000 seeds
  near(seedCount(1, 40), 25_000);
});

test("rejects impossible inputs", () => {
  assert.throws(() => seedByPopulation(0, 40, 90, 98, 90, 0));
  assert.throws(() => seedByPopulation(1000, 0, 90, 98, 90, 0));
  assert.throws(() => populationFromSpacing(0, 10, 1));
  assert.throws(() => populationFromSpacing(30, 10, 0));
});

test("mass is shown in a friendly unit", () => {
  assert.deepEqual(formatMass(0.35), { value: 350, unit: "g" });
  assert.deepEqual(formatMass(12.5), { value: 12.5, unit: "kg" });
  assert.deepEqual(formatMass(7500), { value: 7.5, unit: "t" });
});
