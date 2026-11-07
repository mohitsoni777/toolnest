import { test } from "node:test";
import assert from "node:assert/strict";
import {
  chunkGroups,
  defaultRanges,
  describeGroup,
  everyPageGroups,
  groupsFromStarts,
  partFileName,
  planBySize,
  rangeGroups,
  startsOf,
  toggleSplitAt,
} from "./logic";

test("every page and fixed-size groups", () => {
  assert.deepEqual(everyPageGroups(3), [[1], [2], [3]]);
  assert.deepEqual(chunkGroups(7, 3), [[1, 2, 3], [4, 5, 6], [7]]);
  assert.throws(() => chunkGroups(7, 0), /at least 1/);
});

test("custom ranges become separate files", () => {
  assert.deepEqual(rangeGroups("1-2, 5, 3-", 6), [[1, 2], [5], [3, 4, 5, 6]]);
  assert.equal(defaultRanges(10), "1-5, 6-10");
  assert.equal(defaultRanges(3), "1-2, 3");
  assert.throws(() => rangeGroups("1-20", 6), /does not exist/);
});

test("split points round-trip through starts", () => {
  const g = groupsFromStarts([4, 7], 9);
  assert.deepEqual(g, [[1, 2, 3], [4, 5, 6], [7, 8, 9]]);
  assert.deepEqual(startsOf(g, 9), [1, 4, 7]);
  assert.equal(startsOf([[1, 2], [4]], 4), null);
});

test("clicking a page toggles a split there", () => {
  assert.equal(toggleSplitAt([[1, 2, 3, 4, 5, 6]], 6, 4), "1-3, 4-6");
  assert.equal(toggleSplitAt([[1, 2, 3], [4, 5, 6]], 6, 4), "1-6");
  assert.equal(toggleSplitAt([[1, 2], [5]], 6, 3), "1-2, 3-6");
});

test("names and descriptions", () => {
  assert.equal(describeGroup([5]), "page 5");
  assert.equal(describeGroup([1, 2, 3, 7]), "pages 1–3, 7");
  assert.equal(partFileName("report", "every", 4, 12, [5]), "report-page-05.pdf");
  assert.equal(partFileName("report", "chunks", 0, 3, [1, 2, 3]), "report-part-01-p1-3.pdf");
  assert.equal(partFileName("report", "ranges", 1, 2, [1, 3]), "report-part-02.pdf");
});

test("size plan packs as many pages as fit under the limit", async () => {
  // Page sizes in bytes; a part costs 100 bytes of overhead plus its pages.
  const pages = [300, 300, 300, 900, 200, 200, 200, 200, 1500, 100];
  let builds = 0;
  const build = async (first: number, last: number) => {
    builds++;
    return 100 + pages.slice(first - 1, last).reduce((s, x) => s + x, 0);
  };
  const plan = await planBySize(pages.length, 1000, build, (n) => n);
  assert.deepEqual(
    plan.map((p) => p.pages),
    [[1, 2, 3], [4], [5, 6, 7, 8], [9], [10]],
  );
  assert.deepEqual(
    plan.map((p) => p.oversized),
    [false, false, false, true, false],
  );
  assert.ok(plan.every((p) => p.oversized || p.result <= 1000));
  assert.ok(builds < 30, `used ${builds} builds`);
  await assert.rejects(planBySize(3, 0, build, (n) => n), /greater than zero/);
});
