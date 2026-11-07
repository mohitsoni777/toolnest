import { test } from "node:test";
import assert from "node:assert/strict";
import { buildSchedule, calculateDeficit, checkDeficitInput, type DeficitInput } from "./logic";

const close = (a: number, b: number, eps = 0.01) => assert.ok(Math.abs(a - b) < eps, `${a} is not within ${eps} of ${b}`);

const base: DeficitInput = { sex: "male", maintenanceKcal: 2300, weightKg: 80, goalKg: 72, mode: "rate", kgPerWeek: 0.5, weeks: null };

test("losing 8 kg at 0.5 kg per week takes 16 weeks and a 550 kcal deficit", () => {
  const r = calculateDeficit(base);
  close(r.toLoseKg, 8);
  close(r.weeks, 16);
  close(r.dailyDeficit, 550);
  close(r.weeklyDeficit, 3850);
  close(r.targetKcal, 1750);
  close(r.deficitPct, 23.913, 0.001);
  assert.equal(r.belowFloor, false);
  assert.equal(r.tooFast, false);
  assert.equal(r.bigDeficit, false);
});

test("a timeline turns into the same weekly rate", () => {
  const r = calculateDeficit({ ...base, mode: "weeks", kgPerWeek: null, weeks: 16 });
  close(r.kgPerWeek, 0.5);
  close(r.dailyDeficit, 550);
});

test("targets under the calorie floor are flagged", () => {
  assert.equal(calculateDeficit({ ...base, maintenanceKcal: 1700 }).belowFloor, true);
  assert.equal(calculateDeficit({ ...base, sex: "female", maintenanceKcal: 1750 }).belowFloor, false);
});

test("more than 1% of body weight per week is too fast", () => {
  assert.equal(calculateDeficit({ ...base, kgPerWeek: 0.8 }).tooFast, false);
  assert.equal(calculateDeficit({ ...base, kgPerWeek: 0.9 }).tooFast, true);
});

test("the schedule starts at the current weight and ends exactly on the goal", () => {
  const rows = buildSchedule(80, 72, 0.5);
  assert.equal(rows.length, 17);
  assert.deepEqual(rows[0], { week: 0, weightKg: 80, lostKg: 0 });
  assert.equal(rows[16].weightKg, 72);
  const odd = buildSchedule(80, 72.7, 0.5);
  assert.equal(odd.length, 16);
  assert.equal(odd[15].weightKg, 72.7);
});

test("splits add back to the deficit", () => {
  const r = calculateDeficit(base);
  for (const s of r.splits) close(s.eatLess + s.burnMore, 550, 5);
  assert.equal(r.splits[0].burnMore, 0);
});

test("input checks", () => {
  assert.equal(checkDeficitInput(base), null);
  assert.match(checkDeficitInput({ ...base, goalKg: 85 }) ?? "", /below your current weight/);
  assert.match(checkDeficitInput({ ...base, kgPerWeek: 3 }) ?? "", /weekly loss/);
  assert.match(checkDeficitInput({ ...base, mode: "weeks", kgPerWeek: null, weeks: 0 }) ?? "", /timeline/);
  assert.match(checkDeficitInput({ ...base, maintenanceKcal: 300 }) ?? "", /Maintenance/);
});
