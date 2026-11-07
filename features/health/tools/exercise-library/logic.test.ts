import { test } from "node:test";
import assert from "node:assert/strict";
import { EXERCISES } from "../../_shared/health-p0-1/exercises";
import { ALL, exerciseCsvRows, exerciseList, filterExercises, toggleFavorite, type LibraryFilter } from "./logic";

const none: LibraryFilter = { q: "", group: ALL, equipment: ALL, level: ALL, kind: ALL, favoritesOnly: false, favorites: [] };

test("no filters returns every exercise", () => {
  assert.equal(filterExercises(EXERCISES, none).length, EXERCISES.length);
});

test("the muscle group filter only returns that group", () => {
  const chest = filterExercises(EXERCISES, { ...none, group: "Chest" });
  assert.ok(chest.length >= 6);
  assert.ok(chest.every((e) => e.group === "Chest"));
});

test("equipment, level and type filters combine", () => {
  const r = filterExercises(EXERCISES, { ...none, equipment: "Dumbbell", level: "Beginner", kind: "Isolation" });
  assert.ok(r.length > 0);
  assert.ok(r.every((e) => e.equipment === "Dumbbell" && e.level === "Beginner" && e.kind === "Isolation"));
});

test("search matches names, muscles and equipment, and every word must match", () => {
  const names = (q: string) => filterExercises(EXERCISES, { ...none, q }).map((e) => e.name);
  assert.ok(names("glutes").includes("Glute bridge"));
  assert.ok(names("GLUTES").includes("Barbell hip thrust"));
  assert.deepEqual(names("goblet"), ["Goblet squat"]);
  assert.ok(names("kettlebell swing").includes("Kettlebell swing"));
  assert.ok(names("barbell squat").includes("Barbell back squat"));
  assert.equal(names("zzzz").length, 0);
});

test("favorites filter and toggle", () => {
  const f = toggleFavorite([], "push-up");
  assert.deepEqual(f, ["push-up"]);
  assert.deepEqual(toggleFavorite(f, "plank"), ["push-up", "plank"]);
  assert.deepEqual(toggleFavorite(["push-up", "plank"], "push-up"), ["plank"]);
  const only = filterExercises(EXERCISES, { ...none, favoritesOnly: true, favorites: ["push-up", "plank"] });
  assert.deepEqual(only.map((e) => e.id).sort(), ["plank", "push-up"]);
});

test("export helpers", () => {
  const two = EXERCISES.slice(0, 2);
  const rows = exerciseCsvRows(two);
  assert.equal(rows.length, 3);
  assert.equal(rows[0][0], "Exercise");
  assert.equal(rows[1][0], two[0].name);
  assert.equal(exerciseList(two).split("\n").length, 2);
});
