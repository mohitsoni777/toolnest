import { test } from "node:test";
import assert from "node:assert/strict";
import { ACTIVITY_LEVELS, KJ_PER_KCAL, bmr, dailyCalories, formulaSteps } from "./logic";

const near = (actual: number, expected: number, tolerance = 1e-9) => assert.ok(Math.abs(actual - expected) < tolerance, `${actual} vs ${expected}`);

test("Mifflin-St Jeor", () => {
  // Men:   10 x 80 + 6.25 x 180 - 5 x 30 + 5 = 800 + 1125 - 150 + 5 = 1780
  // Women: 10 x 60 + 6.25 x 165 - 5 x 25 - 161 = 600 + 1031.25 - 125 - 161 = 1345.25
  near(bmr("mifflin", "male", 80, 180, 30), 1780);
  near(bmr("mifflin", "female", 60, 165, 25), 1345.25);
  near(bmr("mifflin", "male", 70, 175, 30), 1648.75); // 700 + 1093.75 - 150 + 5
});

test("revised Harris-Benedict (Roza and Shizgal)", () => {
  // Men:   88.362 + 13.397 x 80 + 4.799 x 180 - 5.677 x 30 = 88.362 + 1071.76 + 863.82 - 170.31 = 1853.632
  // Women: 447.593 + 9.247 x 60 + 3.098 x 165 - 4.330 x 25 = 447.593 + 554.82 + 511.17 - 108.25 = 1405.333
  near(bmr("harris-revised", "male", 80, 180, 30), 1853.632, 1e-6);
  near(bmr("harris-revised", "female", 60, 165, 25), 1405.333, 1e-6);
});

test("original Harris-Benedict (1919)", () => {
  // Men:   66.4730 + 13.7516 x 80 + 5.0033 x 180 - 6.7550 x 30 = 66.473 + 1100.128 + 900.594 - 202.65 = 1864.545
  // Women: 655.0955 + 9.5634 x 60 + 1.8496 x 165 - 4.6756 x 25 = 655.0955 + 573.804 + 305.184 - 116.89 = 1417.1935
  near(bmr("harris-original", "male", 80, 180, 30), 1864.545, 1e-6);
  near(bmr("harris-original", "female", 60, 165, 25), 1417.1935, 1e-6);
});

test("the three equations agree to within about 5 percent for a typical adult", () => {
  const values = (["mifflin", "harris-revised", "harris-original"] as const).map((f) => bmr(f, "male", 80, 180, 30));
  assert.ok(Math.max(...values) / Math.min(...values) < 1.06);
});

test("older age lowers BMR and more weight raises it", () => {
  assert.ok(bmr("mifflin", "male", 80, 180, 50) < bmr("mifflin", "male", 80, 180, 30));
  assert.ok(bmr("mifflin", "male", 90, 180, 30) > bmr("mifflin", "male", 80, 180, 30));
  near(bmr("mifflin", "male", 80, 180, 30) - bmr("mifflin", "female", 80, 180, 30), 166); // the +5 versus -161 constants
});

test("daily calories by activity level", () => {
  // 1780 x 1.2 = 2136; x 1.375 = 2447.5; x 1.55 = 2759; x 1.725 = 3070.5; x 1.9 = 3382
  const out = ACTIVITY_LEVELS.map((a) => dailyCalories(1780, a.factor));
  near(out[0], 2136);
  near(out[1], 2447.5);
  near(out[2], 2759);
  near(out[3], 3070.5);
  near(out[4], 3382);
  assert.deepEqual(ACTIVITY_LEVELS.map((a) => a.factor), [1.2, 1.375, 1.55, 1.725, 1.9]);
});

test("kilojoules", () => {
  near(1780 * KJ_PER_KCAL, 7447.52); // 1 kcal = 4.184 kJ
});

test("the worked equation shows the person's numbers", () => {
  const steps = formulaSteps("mifflin", "male", 80, 180, 30);
  assert.match(steps[0], /Mifflin-St Jeor, men: BMR = 10 × weight \+ 6.25 × height − 5 × age \+ 5/);
  assert.match(steps[1], /10 × 80 \+ 6.25 × 180 − 5 × 30 \+ 5 = 1780/);
  const women = formulaSteps("mifflin", "female", 60, 165, 25);
  assert.match(women[1], /10 × 60 \+ 6.25 × 165 − 5 × 25 − 161 = 1345.25/);
  const hb = formulaSteps("harris-revised", "female", 60, 165, 25);
  assert.match(hb[1], /447.593 \+ 9.247 × 60 \+ 3.098 × 165 − 4.33 × 25 = 1405.333/);
});
