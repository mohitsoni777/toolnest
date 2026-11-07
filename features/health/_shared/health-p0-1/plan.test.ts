import { test } from "node:test";
import assert from "node:assert/strict";
import { LEVELS, findExerciseByName } from "./exercises";
import { MODE_EQUIPMENT, buildPlan, estimateSessionMinutes, isTimedReps, repsMidpoint, type EquipmentMode, type PlanGoal, type PlanInput } from "./plan";

const GOALS: PlanGoal[] = ["muscle", "strength", "fatloss", "fitness", "endurance"];
const MODES: EquipmentMode[] = ["gym", "dumbbells", "bodyweight"];
const isFinisher = (name: string) => name.startsWith("Cardio finisher");

function* allInputs(): Generator<PlanInput> {
  for (const goal of GOALS) for (const days of [2, 3, 4, 5, 6]) for (const level of LEVELS) for (const equipment of MODES) for (const minutes of [30, 45, 60, 75, 90]) yield { goal, days, level, equipment, minutes };
}

const base: PlanInput = { goal: "muscle", days: 3, level: "Beginner", equipment: "gym", minutes: 60 };

test("a 3-day plan trains Monday, Wednesday and Friday", () => {
  const plan = buildPlan(base);
  assert.deepEqual(plan.sessions.map((s) => s.day), ["Mon", "Wed", "Fri"]);
  assert.equal(plan.split, "Full body, 3 days");
  assert.deepEqual([...new Set(plan.rows.map((r) => r.day))], ["Mon", "Wed", "Fri"]);
});

test("the same inputs always give the same plan", () => {
  assert.deepEqual(buildPlan(base), buildPlan(base));
});

test("every combination gives sessions of at least 3 exercises with no repeats in a day", () => {
  for (const input of allInputs()) {
    const plan = buildPlan(input);
    assert.equal(plan.sessions.length, input.days);
    for (const s of plan.sessions) {
      const names = plan.rows.filter((r) => r.day === s.day).map((r) => r.exercise);
      assert.ok(names.length >= 3, JSON.stringify(input) + " " + s.day);
      assert.equal(new Set(names).size, names.length, JSON.stringify(input) + " " + s.day);
    }
  }
});

test("every exercise in a plan exists in the library and respects the equipment", () => {
  for (const input of allInputs()) {
    for (const r of buildPlan(input).rows) {
      if (isFinisher(r.exercise)) continue;
      const ex = findExerciseByName(r.exercise);
      assert.ok(ex, `${r.exercise} is not in the library`);
      assert.ok(MODE_EQUIPMENT[input.equipment].includes(ex.equipment), `${r.exercise} needs ${ex.equipment} (${input.equipment})`);
      assert.equal(r.group, ex.group);
    }
  }
});

test("sessions roughly fit the minutes asked for", () => {
  for (const input of allInputs()) {
    for (const s of buildPlan(input).sessions) {
      assert.ok(s.minutes <= input.minutes + 8, `${JSON.stringify(input)} ${s.day} takes ${s.minutes} min`);
    }
  }
});

test("beginners get at most 3 sets on compound lifts and strength uses low reps", () => {
  const beginner = buildPlan({ ...base, goal: "strength" });
  assert.ok(beginner.rows.every((r) => r.sets <= 3));
  assert.ok(beginner.rows.some((r) => r.reps === "3-5"));
  const advanced = buildPlan({ ...base, goal: "strength", level: "Advanced" });
  assert.ok(advanced.rows.some((r) => r.sets === 5));
});

test("fat loss and endurance plans add a cardio finisher to each session", () => {
  for (const goal of ["fatloss", "endurance"] as const) {
    const plan = buildPlan({ ...base, goal });
    for (const s of plan.sessions) assert.equal(plan.rows.filter((r) => r.day === s.day && isFinisher(r.exercise)).length, 1);
  }
  assert.equal(buildPlan(base).rows.filter((r) => isFinisher(r.exercise)).length, 0);
});

test("timed exercises get seconds instead of reps", () => {
  const plank = buildPlan(base).rows.find((r) => r.exercise === "Plank");
  assert.ok(plank);
  assert.ok(isTimedReps(plank.reps));
});

test("bodyweight plans only use bodyweight exercises", () => {
  for (const r of buildPlan({ ...base, equipment: "bodyweight", days: 6 }).rows) {
    if (isFinisher(r.exercise)) continue;
    assert.equal(findExerciseByName(r.exercise)?.equipment, "Bodyweight", r.exercise);
  }
});

test("day counts outside 2 to 6 are clamped", () => {
  assert.equal(buildPlan({ ...base, days: 9 }).sessions.length, 6);
  assert.equal(buildPlan({ ...base, days: 0 }).sessions.length, 2);
});

test("session minutes and reps helpers", () => {
  assert.equal(estimateSessionMinutes([{ sets: 3, rest: 60, reps: "8-12" }]), Math.round((3 * 100) / 60 + 5));
  assert.equal(estimateSessionMinutes([{ sets: 1, rest: 0, reps: "10-15 min" }]), 18);
  assert.equal(repsMidpoint("8-12"), 10);
  assert.equal(repsMidpoint("10"), 10);
  assert.equal(repsMidpoint("30-45 s"), 37.5);
  assert.equal(repsMidpoint("AMRAP"), null);
  assert.equal(isTimedReps("30-45 s"), true);
  assert.equal(isTimedReps("8-12"), false);
});
