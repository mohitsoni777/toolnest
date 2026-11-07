import { test } from "node:test";
import assert from "node:assert/strict";
import {
  calculateBodyFat,
  checkBodyFatInput,
  classifyBodyFat,
  deurenbergBodyFat,
  navyBodyFat,
  type BodyFatInput,
} from "./logic";

const close = (a: number, b: number, eps = 0.01) => assert.ok(Math.abs(a - b) < eps, `${a} is not within ${eps} of ${b}`);

const man: BodyFatInput = { sex: "male", heightCm: 180, neckCm: 38, waistCm: 85, hipCm: null, weightKg: 80, ageYears: 30 };
const woman: BodyFatInput = { sex: "female", heightCm: 165, neckCm: 33, waistCm: 75, hipCm: 100, weightKg: 60, ageYears: 30 };

test("US Navy formula for men: 180 cm, neck 38 cm, waist 85 cm is about 16.2%", () => {
  close(navyBodyFat("male", 180, 38, 85, null), 16.15, 0.01);
});

test("US Navy formula for women: 165 cm, neck 33, waist 75, hip 100 is about 29.7%", () => {
  close(navyBodyFat("female", 165, 33, 75, 100), 29.74, 0.01);
});

test("a bigger waist means more body fat", () => {
  assert.ok(navyBodyFat("male", 180, 38, 95, null) > navyBodyFat("male", 180, 38, 85, null));
});

test("Deurenberg BMI-based estimate", () => {
  close(deurenbergBodyFat(22.857, 30, "male"), 18.13, 0.01);
  close(deurenbergBodyFat(22.857, 30, "female"), 18.13 + 10.8, 0.01);
});

test("ACE categories differ by sex", () => {
  assert.equal(classifyBodyFat("male", 16).id, "fitness");
  assert.equal(classifyBodyFat("female", 16).id, "athletes");
  assert.equal(classifyBodyFat("male", 25).id, "obese");
  assert.equal(classifyBodyFat("female", 31.9).id, "average");
  assert.equal(classifyBodyFat("female", 32).id, "obese");
  assert.equal(classifyBodyFat("male", 5.9).id, "essential");
});

test("fat mass and lean mass add up to body weight", () => {
  const r = calculateBodyFat(man);
  assert.equal(r.category.id, "fitness");
  close((r.fatMassKg ?? 0) + (r.leanMassKg ?? 0), 80, 1e-9);
  close(r.fatMassKg ?? 0, (80 * 16.15) / 100, 0.01);
  assert.ok(r.bmiEstimate !== null);
  assert.equal(r.belowEssential, false);
});

test("weight and age are optional", () => {
  const r = calculateBodyFat({ ...man, weightKg: null, ageYears: null });
  assert.equal(r.fatMassKg, null);
  assert.equal(r.leanMassKg, null);
  assert.equal(r.bmiEstimate, null);
});

test("input checks", () => {
  assert.equal(checkBodyFatInput(man), null);
  assert.equal(checkBodyFatInput(woman), null);
  assert.match(checkBodyFatInput({ ...man, neckCm: 45, waistCm: 41 }) ?? "", /larger than your neck/);
  assert.match(checkBodyFatInput({ ...woman, hipCm: null }) ?? "", /Hip/);
  assert.match(checkBodyFatInput({ ...man, neckCm: 5 }) ?? "", /Neck/);
  assert.match(checkBodyFatInput({ ...man, heightCm: 20 }) ?? "", /Height/);
});

test("unrealistic measurements are rejected", () => {
  // Neck almost as wide as the waist pushes the estimate below zero.
  assert.match(checkBodyFatInput({ ...man, neckCm: 60, waistCm: 61 }) ?? "", /unrealistic/);
});
