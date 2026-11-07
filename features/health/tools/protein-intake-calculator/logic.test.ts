import { test } from "node:test";
import assert from "node:assert/strict";
import { calculateProtein, checkProteinInput, type ProteinInput } from "./logic";

const close = (a: number, b: number, eps = 0.01) => assert.ok(Math.abs(a - b) < eps, `${a} is not within ${eps} of ${b}`);

const base: ProteinInput = { weightKg: 70, activity: 2, goal: "build", olderAdult: false, meals: 4, dailyKcal: 2600 };

test("70 kg, moderately active, building muscle needs about 126 g a day", () => {
  const r = calculateProtein(base);
  assert.equal(r.rate.perKg, 1.8);
  assert.equal(r.grams, 126);
  assert.equal(r.low, 112);
  assert.equal(r.high, 140);
  assert.equal(r.proteinKcal, 504);
  close(r.kcalShare ?? 0, (504 / 2600) * 100, 0.001);
  assert.equal(r.perMeal, 32);
  assert.equal(r.rdaGrams, 56);
  close(r.perLb, 1.8 * 0.45359237, 1e-9);
});

test("without calories there is no calorie share", () => {
  assert.equal(calculateProtein({ ...base, dailyKcal: null }).kcalShare, null);
});

test("goal changes the target at the same activity level", () => {
  const r = calculateProtein(base);
  const byGoal = Object.fromEntries(r.byGoal.map((g) => [g.goal, g.grams]));
  assert.equal(byGoal.maintain, Math.round(1.2 * 70));
  assert.equal(byGoal.lose, Math.round(1.6 * 70));
  assert.equal(byGoal.build, 126);
  assert.equal(byGoal.endurance, Math.round(1.4 * 70));
});

test("activity table has five rows that rise with activity", () => {
  const r = calculateProtein(base);
  assert.equal(r.byActivity.length, 5);
  for (let i = 1; i < 5; i++) assert.ok(r.byActivity[i].grams >= r.byActivity[i - 1].grams);
});

test("older adults get at least 1.2 g per kg", () => {
  const r = calculateProtein({ ...base, goal: "maintain", activity: 0, olderAdult: true });
  assert.equal(r.rate.perKg, 1.2);
  assert.equal(r.grams, 84);
  assert.equal(calculateProtein({ ...base, goal: "maintain", activity: 0 }).grams, 56);
});

test("input checks", () => {
  assert.equal(checkProteinInput(base), null);
  assert.match(checkProteinInput({ ...base, weightKg: 10 }) ?? "", /Weight/);
  assert.match(checkProteinInput({ ...base, meals: 0 }) ?? "", /Meals/);
  assert.match(checkProteinInput({ ...base, meals: 2.5 }) ?? "", /Meals/);
  assert.match(checkProteinInput({ ...base, dailyKcal: 100 }) ?? "", /calories/);
});
