import { test } from "node:test";
import assert from "node:assert/strict";
import { calculateBmi, checkBmiInput } from "./logic";

const close = (a: number, b: number, eps = 0.001) => assert.ok(Math.abs(a - b) < eps, `${a} is not within ${eps} of ${b}`);

test("70 kg at 175 cm is a BMI of 22.9, normal weight", () => {
  const r = calculateBmi({ weightKg: 70, heightCm: 175, scheme: "who", ageYears: null });
  close(r.bmi, 22.857);
  assert.equal(r.band.id, "normal");
  close(r.healthy.minKg, 56.66, 0.01);
  close(r.healthy.maxKg, 76.26, 0.01);
  assert.deepEqual(r.distance, { direction: "none", kg: 0 });
  close(r.prime, 0.914, 0.001);
});

test("95 kg at 170 cm is obesity class I and 23 kg above the healthy range", () => {
  const r = calculateBmi({ weightKg: 95, heightCm: 170, scheme: "who", ageYears: 40 });
  close(r.bmi, 32.872);
  assert.equal(r.band.id, "ob1");
  assert.equal(r.distance.direction, "lose");
  close(r.distance.kg, 95 - 24.9 * 1.7 * 1.7);
  assert.equal(r.isMinor, false);
});

test("an underweight result shows how much to gain", () => {
  const r = calculateBmi({ weightKg: 50, heightCm: 170, scheme: "who", ageYears: null });
  assert.equal(r.band.id, "under");
  assert.equal(r.distance.direction, "gain");
  close(r.distance.kg, 18.5 * 2.89 - 50);
});

test("Asia-Pacific cut-offs call 24 overweight while WHO calls it normal", () => {
  // 24.0 at 170 cm = 69.36 kg
  const kg = 24 * 2.89;
  assert.equal(calculateBmi({ weightKg: kg, heightCm: 170, scheme: "who", ageYears: null }).band.id, "normal");
  const asia = calculateBmi({ weightKg: kg, heightCm: 170, scheme: "asia", ageYears: null });
  assert.equal(asia.band.id, "over");
  assert.equal(asia.distance.direction, "lose");
});

test("the table has one current row and open-ended first and last rows", () => {
  const r = calculateBmi({ weightKg: 70, heightCm: 175, scheme: "who", ageYears: null });
  assert.equal(r.rows.length, 6);
  assert.equal(r.rows.filter((x) => x.current).length, 1);
  assert.equal(r.rows[0].minKg, null);
  assert.equal(r.rows[5].maxKg, null);
  assert.equal(calculateBmi({ weightKg: 70, heightCm: 175, scheme: "asia", ageYears: null }).rows.length, 5);
});

test("minors are flagged", () => {
  assert.equal(calculateBmi({ weightKg: 50, heightCm: 160, scheme: "who", ageYears: 15 }).isMinor, true);
});

test("input checks give plain messages", () => {
  assert.equal(checkBmiInput({ weightKg: 70, heightCm: 175 }), null);
  assert.match(checkBmiInput({ weightKg: 70, heightCm: 10 }) ?? "", /Height/);
  assert.match(checkBmiInput({ weightKg: 0, heightCm: 175 }) ?? "", /Weight/);
});
