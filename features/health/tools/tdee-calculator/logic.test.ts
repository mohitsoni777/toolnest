import { test } from "node:test";
import assert from "node:assert/strict";
import { calculateTdee, checkTdeeInput, goalRows, type TdeeInput } from "./logic";

const close = (a: number, b: number, eps = 0.01) => assert.ok(Math.abs(a - b) < eps, `${a} is not within ${eps} of ${b}`);

const base: TdeeInput = {
  source: "calc",
  knownBmr: null,
  sex: "male",
  weightKg: 70,
  heightCm: 175,
  ageYears: 30,
  bodyFatPct: null,
  formula: "mifflin",
  activity: "moderate",
  system: "metric",
};

test("TDEE is Mifflin-St Jeor BMR times the activity factor", () => {
  const r = calculateTdee(base);
  close(r.bmr, 1648.75);
  close(r.tdee, 1648.75 * 1.55);
  assert.equal(r.level.id, "moderate");
  assert.equal(r.byActivity.length, 5);
  close(r.byActivity[0].calories, 1648.75 * 1.2);
});

test("a typed-in BMR is used as it is", () => {
  const r = calculateTdee({ ...base, source: "known", knownBmr: 1800, activity: "sedentary" });
  assert.equal(r.bmr, 1800);
  close(r.tdee, 2160);
});

test("goal rows run from fast loss to gain, with 7,700 kcal per kg", () => {
  const rows = goalRows(2500, "metric", 1500);
  assert.equal(rows.length, 7);
  assert.equal(rows[0].label, "Very fast loss (1 kg/week)");
  close(rows[0].difference, -1100);
  close(rows[1].difference, -825);
  close(rows[2].difference, -550);
  assert.equal(rows[4].difference, 0);
  assert.equal(rows[4].calories, 2500);
  close(rows[6].calories, 2500 + 550);
});

test("imperial paces are in pounds per week", () => {
  const rows = goalRows(2500, "imperial", 1500);
  assert.equal(rows[2].label, "Steady loss (1 lb/week)");
  // 1 lb/week is about 499 kcal a day with 7,700 kcal per kg
  close(rows[2].difference, -(0.45359237 * 7700) / 7, 0.001);
});

test("rows below the calorie floor are flagged", () => {
  const rows = goalRows(1800, "metric", 1500);
  assert.equal(rows[0].belowFloor, true);
  assert.equal(rows[4].belowFloor, false);
});

test("input checks", () => {
  assert.equal(checkTdeeInput(base), null);
  assert.match(checkTdeeInput({ ...base, source: "known", knownBmr: 100 }) ?? "", /BMR/);
  assert.equal(checkTdeeInput({ ...base, source: "known", knownBmr: 1700 }), null);
  assert.match(checkTdeeInput({ ...base, formula: "katch" }) ?? "", /body fat/);
  assert.match(checkTdeeInput({ ...base, ageYears: 4 }) ?? "", /age/);
});
