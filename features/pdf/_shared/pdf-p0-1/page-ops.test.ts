import { test } from "node:test";
import assert from "node:assert/strict";
import { arrayMove, interleaveHalves, isIdentityOrder, moveGroup, moveSelectedTo, nudgeSelected, oddThenEven, reverseOrder } from "./page-ops";

const abc = ["a", "b", "c", "d", "e", "f"];

test("single drag moves one item to the drop slot", () => {
  assert.deepEqual(arrayMove(abc, 0, 3), ["b", "c", "d", "a", "e", "f"]);
  assert.deepEqual(moveGroup(abc, new Set(), "e", "b"), ["a", "e", "b", "c", "d", "f"]);
});

test("dragging one of several selected items moves the whole group", () => {
  // Drag "a" (selected with "c") forward onto "e": group lands after "e".
  assert.deepEqual(moveGroup(abc, new Set(["a", "c"]), "a", "e"), ["b", "d", "e", "a", "c", "f"]);
  // Drag "f" (selected with "d") backward onto "b": group lands before "b".
  assert.deepEqual(moveGroup(abc, new Set(["d", "f"]), "f", "b"), ["a", "d", "f", "b", "c", "e"]);
  // Dropping onto another member keeps the group at that member's place.
  assert.deepEqual(moveGroup(abc, new Set(["b", "e"]), "b", "e"), ["a", "c", "d", "b", "e", "f"]);
});

test("nudges a selection one step at a time", () => {
  assert.deepEqual(nudgeSelected(abc, new Set(["c", "d"]), -1), ["a", "c", "d", "b", "e", "f"]);
  assert.deepEqual(nudgeSelected(abc, new Set(["a"]), -1), abc);
  assert.deepEqual(nudgeSelected(abc, new Set(["e", "f"]), 1), abc);
  assert.deepEqual(nudgeSelected(abc, new Set(["a", "c"]), 1), ["b", "a", "d", "c", "e", "f"]);
});

test("moves a selection to the start or end", () => {
  assert.deepEqual(moveSelectedTo(abc, new Set(["e", "b"]), "start"), ["b", "e", "a", "c", "d", "f"]);
  assert.deepEqual(moveSelectedTo(abc, new Set(["a"]), "end"), ["b", "c", "d", "e", "f", "a"]);
});

test("quick orders", () => {
  assert.deepEqual(reverseOrder([1, 2, 3]), [3, 2, 1]);
  assert.deepEqual(oddThenEven([1, 2, 3, 4, 5]), [1, 3, 5, 2, 4]);
  // Fronts 1,3,5 scanned first; backs 6,4,2 scanned after flipping the stack.
  assert.deepEqual(interleaveHalves(["1", "3", "5", "6", "4", "2"], true), ["1", "2", "3", "4", "5", "6"]);
  assert.deepEqual(interleaveHalves([1, 2, 3, 4, 5], false), [1, 4, 2, 5, 3]);
  assert.equal(isIdentityOrder([0, 1, 2]), true);
  assert.equal(isIdentityOrder([1, 0]), false);
});
