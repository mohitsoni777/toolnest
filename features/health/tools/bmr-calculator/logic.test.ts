import { test } from "node:test";
import assert from "node:assert/strict";
import { bmrByFormula, calculateBmr, checkBmrInput, needsBodyFat, type BmrInput } from "./logic";

const close = (a: number, b: number, eps = 0.01) => assert.ok(Math.abs(a - b) < eps, `${a} is not within ${eps} of ${b}`);

const man: BmrInput = { sex: "male", weightKg: 70, heightCm: 175, ageYears: 30, bodyFatPct: null, formula: "mifflin" };

test("Mifflin-St Jeor for a 30-year-old man, 70 kg, 175 cm is 1,648.75 kcal", () => {
  const r = calculateBmr(man);
  close(r.bmr, 1648.75);
  close(r.perHour, 68.698, 0.001);
  close(r.kilojoules, 1648.75 * 4.184, 0.01);
});

test("the female constant is 166 kcal lower", () => {
  const woman = bmrByFormula("mifflin", { ...man, sex: "female" }) ?? 0;
  close(woman, 1648.75 - 166);
});

test("revised Harris-Benedict", () => {
  close(bmrByFormula("harris", man) ?? 0, 1695.667, 0.001);
});

test("lean-mass formulas need body fat and use it", () => {
  assert.equal(bmrByFormula("katch", man), null);
  const withFat = { ...man, bodyFatPct: 20 };
  close(bmrByFormula("katch", withFat) ?? 0, 1579.6);
  close(bmrByFormula("cunningham", withFat) ?? 0, 1732);
  assert.equal(needsBodyFat("katch"), true);
  assert.equal(needsBodyFat("mifflin"), false);
});

test("activity table multiplies the chosen BMR", () => {
  const r = calculateBmr(man);
  assert.equal(r.byActivity.length, 5);
  close(r.byActivity[0].calories, 1648.75 * 1.2);
  close(r.byActivity[4].calories, 1648.75 * 1.9);
});

test("the comparison lists every formula, with null where body fat is missing", () => {
  const r = calculateBmr(man);
  assert.deepEqual(
    r.all.map((x) => x.bmr === null),
    [false, false, true, true],
  );
});

test("input checks", () => {
  assert.equal(checkBmrInput(man), null);
  assert.match(checkBmrInput({ ...man, ageYears: 5 }) ?? "", /age/);
  assert.match(checkBmrInput({ ...man, heightCm: 20 }) ?? "", /Height/);
  assert.match(checkBmrInput({ ...man, weightKg: 5 }) ?? "", /Weight/);
  assert.match(checkBmrInput({ ...man, formula: "katch" }) ?? "", /body fat/);
  assert.equal(checkBmrInput({ ...man, formula: "katch", bodyFatPct: 20 }), null);
  assert.equal(calculateBmr({ ...man, ageYears: 16 }).isMinor, true);
});
