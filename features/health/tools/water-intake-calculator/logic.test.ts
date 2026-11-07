import { test } from "node:test";
import assert from "node:assert/strict";
import { SCHEDULE, calculateWater, checkWaterInput, mlToFlOz, mlToLiters, type WaterInput } from "./logic";

const close = (a: number, b: number, eps = 0.01) => assert.ok(Math.abs(a - b) < eps, `${a} is not within ${eps} of ${b}`);

const base: WaterInput = { weightKg: 70, activity: 2, exerciseMinutes: null, climate: "temperate", situation: "none" };

test("70 kg, moderately active needs about 2.65 L", () => {
  const r = calculateWater(base);
  close(r.baseMl, 2310);
  assert.equal(r.minutes, 40);
  close(r.exerciseMl, 333.333, 0.001);
  close(r.rawMl, 2643.333, 0.001);
  assert.equal(r.totalMl, 2650);
  close(r.perHourMl, 165.625);
});

test("typed exercise minutes override the activity level", () => {
  const r = calculateWater({ ...base, exerciseMinutes: 120 });
  assert.equal(r.minutes, 120);
  close(r.exerciseMl, 1000);
  assert.equal(calculateWater({ ...base, activity: 0 }).exerciseMl, 0);
});

test("hot weather adds 10 or 20 percent of the subtotal", () => {
  const hot = calculateWater({ ...base, climate: "hot" });
  close(hot.climateMl, 264.333, 0.001);
  const veryHot = calculateWater({ ...base, climate: "veryhot" });
  close(veryHot.climateMl, 528.667, 0.001);
});

test("pregnancy and breastfeeding add a fixed allowance", () => {
  close(calculateWater({ ...base, situation: "pregnant" }).rawMl - calculateWater(base).rawMl, 300);
  close(calculateWater({ ...base, situation: "breastfeeding" }).rawMl - calculateWater(base).rawMl, 700);
});

test("components add up to the raw total", () => {
  const r = calculateWater({ ...base, climate: "hot", situation: "pregnant" });
  close(r.baseMl + r.exerciseMl + r.climateMl + r.situationMl, r.rawMl, 1e-9);
});

test("unit conversions and schedule shares", () => {
  close(mlToLiters(2650), 2.65);
  close(mlToFlOz(2650), 89.6, 0.05);
  close(
    SCHEDULE.reduce((s, [, share]) => s + share, 0),
    1,
    1e-9,
  );
});

test("input checks", () => {
  assert.equal(checkWaterInput(base), null);
  assert.match(checkWaterInput({ ...base, weightKg: 5 }) ?? "", /Weight/);
  assert.match(checkWaterInput({ ...base, exerciseMinutes: 1000 }) ?? "", /Exercise/);
});
