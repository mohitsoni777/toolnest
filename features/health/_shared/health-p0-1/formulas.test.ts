import { test } from "node:test";
import assert from "node:assert/strict";
import {
  ACTIVITY_LEVELS,
  BMI_BANDS,
  bandWeightRangeKg,
  bmi,
  classifyBmi,
  cunningham,
  distanceToHealthyRange,
  harrisBenedictRevised,
  healthyWeightRangeKg,
  katchMcArdle,
  kcalPerDayForWeeklyChange,
  leanMassKg,
  macroSplit,
  mifflinStJeor,
  minDailyCalories,
  projectWeights,
  proteinRate,
  tdee,
  weeklyChangeForDailyKcal,
} from "./formulas";

const close = (a: number, b: number, eps = 0.001) => assert.ok(Math.abs(a - b) < eps, `${a} is not within ${eps} of ${b}`);

test("BMI = kg / m²", () => {
  close(bmi(70, 175), 22.857, 0.001);
  close(bmi(95, 170), 32.872, 0.001);
});

test("WHO categories change exactly at 18.5, 25, 30, 35 and 40", () => {
  assert.equal(classifyBmi(18.49).id, "under");
  assert.equal(classifyBmi(18.5).id, "normal");
  assert.equal(classifyBmi(24.99).id, "normal");
  assert.equal(classifyBmi(25).id, "over");
  assert.equal(classifyBmi(29.99).id, "over");
  assert.equal(classifyBmi(30).id, "ob1");
  assert.equal(classifyBmi(35).id, "ob2");
  assert.equal(classifyBmi(40).id, "ob3");
  assert.equal(BMI_BANDS.who.length, 6);
});

test("Asia-Pacific cut-offs flag overweight from 23 and obesity from 25", () => {
  assert.equal(classifyBmi(22.9, "asia").id, "normal");
  assert.equal(classifyBmi(23, "asia").id, "over");
  assert.equal(classifyBmi(25, "asia").id, "ob1");
  assert.equal(classifyBmi(30, "asia").id, "ob2");
});

test("healthy weight range at 170 cm is 53.5-72.0 kg", () => {
  const r = healthyWeightRangeKg(170);
  close(r.minKg, 53.465);
  close(r.maxKg, 71.961);
  close(healthyWeightRangeKg(170, "asia").maxKg, 66.181);
});

test("band weight limits leave the first and last band open ended", () => {
  const under = bandWeightRangeKg(BMI_BANDS.who[0], 170);
  assert.equal(under.minKg, null);
  close(under.maxKg ?? 0, 18.4 * 2.89);
  const obese = bandWeightRangeKg(BMI_BANDS.who[5], 170);
  assert.equal(obese.maxKg, null);
});

test("distance to the healthy range", () => {
  const lose = distanceToHealthyRange(80, 170);
  assert.equal(lose.direction, "lose");
  close(lose.kg, 80 - 71.961);
  const gain = distanceToHealthyRange(50, 170);
  assert.equal(gain.direction, "gain");
  close(gain.kg, 53.465 - 50);
  assert.deepEqual(distanceToHealthyRange(65, 170), { direction: "none", kg: 0 });
});

test("Mifflin-St Jeor", () => {
  close(mifflinStJeor("male", 70, 175, 30), 1648.75);
  close(mifflinStJeor("female", 60, 165, 25), 1345.25);
});

test("Revised Harris-Benedict", () => {
  close(harrisBenedictRevised("male", 70, 175, 30), 1695.667);
  close(harrisBenedictRevised("female", 60, 165, 25), 1405.333);
});

test("Katch-McArdle and Cunningham use lean body mass", () => {
  const lbm = leanMassKg(70, 20);
  close(lbm, 56);
  close(katchMcArdle(lbm), 1579.6);
  close(cunningham(lbm), 1732);
});

test("TDEE multiplies BMR by the activity factor", () => {
  assert.deepEqual(
    ACTIVITY_LEVELS.map((a) => a.factor),
    [1.2, 1.375, 1.55, 1.725, 1.9],
  );
  close(tdee(1648.75, 1.55), 2555.5625);
});

test("7,700 kcal per kg converts weekly change to daily calories and back", () => {
  close(kcalPerDayForWeeklyChange(0.5), 550);
  close(weeklyChangeForDailyKcal(550), 0.5);
  assert.equal(minDailyCalories("male"), 1500);
  assert.equal(minDailyCalories("female"), 1200);
});

test("weight projection is linear", () => {
  assert.deepEqual(projectWeights(80, -0.5, 4), [80, 79.5, 79, 78.5, 78]);
});

test("protein rate follows goal and activity", () => {
  const build = proteinRate("build", 2);
  assert.equal(build.perKg, 1.8);
  close(build.lowPerKg, 1.6);
  close(build.highPerKg, 2.0);
  const rda = proteinRate("maintain", 0);
  assert.equal(rda.perKg, 0.8);
  assert.equal(rda.lowPerKg, 0.8);
  const older = proteinRate("maintain", 0, true);
  assert.equal(older.perKg, 1.2);
  close(older.lowPerKg, 1.0);
});

test("macro split adds back to the calorie target", () => {
  const m = macroSplit(2000, 150, 0.25);
  close(m.fatG, 55.556, 0.01);
  close(m.carbsG, 225, 0.01);
  close(m.proteinG * 4 + m.carbsG * 4 + m.fatG * 9, 2000, 0.01);
});
