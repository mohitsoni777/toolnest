import { test } from "node:test";
import assert from "node:assert/strict";
import { extractFileName, extractGroups, selectionProblem } from "./logic";

test("one file keeps document order and drops duplicates", () => {
  assert.deepEqual(extractGroups(new Set([4, 0, 2]), "single"), [[0, 2, 4]]);
  assert.deepEqual(extractGroups([3, 3, 1], "single"), [[1, 3]]);
});

test("separate mode makes one group per page", () => {
  assert.deepEqual(extractGroups([2, 0], "separate"), [[0], [2]]);
  assert.deepEqual(extractGroups([], "separate"), []);
});

test("file names describe the pages", () => {
  assert.equal(extractFileName("deck", [4], 12), "deck-page-05.pdf");
  assert.equal(extractFileName("deck", [0, 1, 2, 6], 12), "deck-pages-1-3_7.pdf");
  const many = Array.from({ length: 40 }, (_, i) => i * 2);
  assert.equal(extractFileName("deck", many, 100), "deck-extracted.pdf");
});

test("explains an empty selection", () => {
  assert.match(selectionProblem(0, 5) ?? "", /Select at least one page/);
  assert.equal(selectionProblem(2, 5), null);
});
