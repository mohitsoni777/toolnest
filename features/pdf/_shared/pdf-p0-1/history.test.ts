import { test } from "node:test";
import assert from "node:assert/strict";
import { createHistory, historyReducer, pushHistory, redoHistory, undoHistory } from "./history";

test("undo and redo walk through states", () => {
  let h = createHistory(1);
  h = pushHistory(h, 2);
  h = pushHistory(h, 3);
  h = undoHistory(h);
  assert.equal(h.present, 2);
  h = undoHistory(h);
  assert.equal(h.present, 1);
  h = undoHistory(h);
  assert.equal(h.present, 1);
  h = redoHistory(h);
  assert.equal(h.present, 2);
});

test("a new change clears redo", () => {
  let h = pushHistory(createHistory("a"), "b");
  h = undoHistory(h);
  h = pushHistory(h, "c");
  assert.equal(h.future.length, 0);
  assert.deepEqual(h.past, ["a"]);
});

test("history is capped and ignores no-op updates", () => {
  let h = createHistory(0);
  for (let i = 1; i <= 150; i++) h = pushHistory(h, i, 100);
  assert.equal(h.past.length, 100);
  const same = pushHistory(h, h.present);
  assert.equal(same, h);
});

test("reducer supports updater functions and reset", () => {
  let h = createHistory(5);
  h = historyReducer(h, { type: "set", value: (n: number) => n * 2 });
  assert.equal(h.present, 10);
  h = historyReducer(h, { type: "reset", value: 1 });
  assert.deepEqual(h, { past: [], present: 1, future: [] });
});
