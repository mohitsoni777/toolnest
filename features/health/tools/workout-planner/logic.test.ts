import { test } from "node:test";
import assert from "node:assert/strict";
import { buildPlanRows, planAsText, sessionMinutesByDay, setStatus, setsByDay, toRowData, volumeOf, weeklySetsByGroup, type PlanRowData } from "./logic";

const row = (over: Partial<PlanRowData>): PlanRowData => ({ day: "Mon", group: "Chest", exercise: "Push-up", sets: 3, reps: "8-12", weight: null, rest: 60, notes: "", ...over });

test("a generated plan becomes table rows with empty weights", () => {
  const rows = buildPlanRows({ goal: "muscle", days: 3, level: "Beginner", equipment: "gym", minutes: 60 });
  assert.ok(rows.length >= 18);
  assert.ok(rows.every((r) => r.weight === null && r.sets > 0 && r.exercise.length > 0));
  assert.deepEqual([...new Set(rows.map((r) => r.day))], ["Mon", "Wed", "Fri"]);
});

test("stored rows are cleaned up", () => {
  const r = toRowData({ day: "Tue", group: "Back", exercise: "Row", sets: "4", reps: 10, weight: "42.5", rest: null, notes: 5 });
  assert.deepEqual(r, { day: "Tue", group: "Back", exercise: "Row", sets: 4, reps: "10", weight: 42.5, rest: null, notes: "" });
  assert.equal(toRowData({ sets: "abc" }).sets, null);
});

test("volume is sets x middle reps x weight, and empty without a weight or for timed work", () => {
  assert.equal(volumeOf(row({ sets: 3, reps: "8-12", weight: 50 })), 3 * 10 * 50);
  assert.equal(volumeOf(row({ sets: 4, reps: "5", weight: 100 })), 2000);
  assert.equal(volumeOf(row({ weight: null })), null);
  assert.equal(volumeOf(row({ reps: "30-45 s", weight: 10 })), null);
  assert.equal(volumeOf(row({ reps: "AMRAP", weight: 10 })), null);
});

test("weekly sets are summed per muscle group and skip cardio and full-body rows", () => {
  const rows = [row({ group: "Chest", sets: 3 }), row({ group: "Chest", sets: 4 }), row({ group: "Back", sets: 5 }), row({ group: "Cardio", sets: 1 }), row({ group: "Full body", sets: 9 })];
  assert.deepEqual(weeklySetsByGroup(rows), [
    { group: "Chest", sets: 7 },
    { group: "Back", sets: 5 },
  ]);
});

test("days come out Monday first with their set counts", () => {
  const rows = [row({ day: "Fri", sets: 3 }), row({ day: "Mon", sets: 4 }), row({ day: "Mon", sets: 2 })];
  assert.deepEqual(setsByDay(rows), [
    { day: "Mon", sets: 6, exercises: 2 },
    { day: "Fri", sets: 3, exercises: 1 },
  ]);
});

test("session minutes use sets, rest and a warm-up", () => {
  const rows = [row({ day: "Mon", sets: 3, rest: 60 }), row({ day: "Mon", sets: 3, rest: 60 })];
  assert.deepEqual(sessionMinutesByDay(rows), [{ day: "Mon", minutes: Math.round((2 * 3 * 100) / 60 + 5) }]);
});

test("set status thresholds", () => {
  assert.equal(setStatus(4).tone, "low");
  assert.equal(setStatus(8).tone, "low");
  assert.equal(setStatus(10).tone, "ok");
  assert.equal(setStatus(20).tone, "ok");
  assert.equal(setStatus(21).tone, "high");
});

test("the plan text lists each day", () => {
  const text = planAsText([row({ weight: 20, notes: "slow" }), row({ day: "Wed", exercise: "Squat", sets: 5, reps: "5", rest: 0 })], "kg");
  assert.equal(text, "Mon\n- Push-up: 3 x 8-12 @ 20 kg, rest 60 s (slow)\n\nWed\n- Squat: 5 x 5");
});
