import { test } from "node:test";
import assert from "node:assert/strict";
import { EQUIPMENT, EXERCISES, LEVELS, MUSCLE_GROUPS, findExerciseByName, getExercise } from "./exercises";

test("ids and names are unique", () => {
  assert.equal(new Set(EXERCISES.map((e) => e.id)).size, EXERCISES.length);
  assert.equal(new Set(EXERCISES.map((e) => e.name.toLowerCase())).size, EXERCISES.length);
});

test("every exercise is fully described", () => {
  for (const e of EXERCISES) {
    assert.ok(MUSCLE_GROUPS.includes(e.group), `${e.id} group`);
    assert.ok(EQUIPMENT.includes(e.equipment), `${e.id} equipment`);
    assert.ok(LEVELS.includes(e.level), `${e.id} level`);
    assert.ok(e.primary.length > 0, `${e.id} needs a primary muscle`);
    assert.ok(e.steps.length >= 3, `${e.id} needs at least 3 steps`);
    assert.ok(e.steps.every((s) => s.length >= 20), `${e.id} steps are too short`);
    assert.ok(e.tip.length >= 20, `${e.id} needs a tip`);
  }
});

test("the spec categories each have plenty of exercises", () => {
  for (const g of ["Chest", "Back", "Legs", "Arms", "Core"] as const) {
    assert.ok(EXERCISES.filter((e) => e.group === g).length >= 6, g);
  }
  assert.ok(EXERCISES.length >= 70);
});

test("lookups", () => {
  assert.equal(getExercise("push-up")?.name, "Push-up");
  assert.equal(findExerciseByName("  goblet SQUAT ")?.id, "goblet-squat");
  assert.equal(findExerciseByName("nope"), undefined);
});
