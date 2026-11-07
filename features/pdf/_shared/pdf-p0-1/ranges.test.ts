import { test } from "node:test";
import assert from "node:assert/strict";
import {
  applySelectionPreset,
  clickSelection,
  formatPageRanges,
  parsePageGroups,
  parsePageSelection,
  parsePageSelectionLenient,
} from "./ranges";

test("formats page lists compactly", () => {
  assert.equal(formatPageRanges([1, 2, 3, 5, 7, 8]), "1-3, 5, 7-8");
  assert.equal(formatPageRanges([5, 3, 4, 4, 1]), "1, 3-5");
  assert.equal(formatPageRanges([]), "");
});

test("parses ranges, keywords and loose separators", () => {
  assert.deepEqual(parsePageSelection("1-3, 5", 10), [1, 2, 3, 5]);
  assert.deepEqual(parsePageSelection("8-", 10), [8, 9, 10]);
  assert.deepEqual(parsePageSelection("3 – 4; 1", 10), [1, 3, 4]);
  assert.deepEqual(parsePageSelection("2 to last", 5), [2, 3, 4, 5]);
  assert.deepEqual(parsePageSelection("odd", 5), [1, 3, 5]);
  assert.deepEqual(parsePageSelection("even", 5), [2, 4]);
  assert.deepEqual(parsePageSelection("all", 3), [1, 2, 3]);
  assert.deepEqual(parsePageSelection("1 3 5", 6), [1, 3, 5]);
  assert.deepEqual(parsePageSelection("", 6), []);
});

test("rejects pages that don't exist and typos", () => {
  assert.throws(() => parsePageSelection("12", 10), /does not exist/);
  assert.throws(() => parsePageSelection("5-2", 10), /backwards/);
  assert.throws(() => parsePageSelection("abc", 10), /not a page number/);
});

test("lenient parsing skips pages past the end", () => {
  assert.deepEqual(parsePageSelectionLenient("1-3, 9", 4), { pages: [1, 2, 3], skipped: 1 });
  assert.deepEqual(parsePageSelectionLenient("2-6", 4), { pages: [2, 3, 4], skipped: 2 });
  assert.throws(() => parsePageSelectionLenient("x", 4));
});

test("groups keep each comma part separate", () => {
  assert.deepEqual(parsePageGroups("1-2, 3, 4-", 6), [[1, 2], [3], [4, 5, 6]]);
  assert.throws(() => parsePageGroups(" ", 6), /at least one/);
});

test("selection presets use 1-based odd/even", () => {
  assert.deepEqual([...applySelectionPreset("odd", 5, new Set())], [0, 2, 4]);
  assert.deepEqual([...applySelectionPreset("even", 5, new Set())], [1, 3]);
  assert.deepEqual([...applySelectionPreset("invert", 4, new Set([0, 3]))], [1, 2]);
});

test("click toggles and shift-click selects a span", () => {
  assert.deepEqual([...clickSelection(new Set([1]), 1, false, null)], []);
  assert.deepEqual([...clickSelection(new Set([1]), 4, true, 1)].sort(), [1, 2, 3, 4]);
});
