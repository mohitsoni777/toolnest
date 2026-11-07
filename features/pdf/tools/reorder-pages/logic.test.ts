import { test } from "node:test";
import assert from "node:assert/strict";
import { interleaveHalves, moveGroup } from "@/features/pdf/_shared/pdf-p0-1/page-ops";
import { loadEditablePdf, reorderPagesInPlace, savePdf } from "@/features/pdf/_shared/pdf-p0-1/pdf-doc";
import { makeSamplePdf, readWithPdfjs } from "@/features/pdf/_shared/pdf-p0-1/test-helpers";
import { clickInOrder, isPermutation, moveCaption, movedCount } from "./logic";

test("counts moved pages", () => {
  assert.equal(movedCount([0, 1, 2]), 0);
  assert.equal(movedCount([2, 1, 0]), 2);
});

test("shift-click selects along the current order", () => {
  const order = [3, 0, 2, 1];
  assert.deepEqual([...clickInOrder(order, new Set(), 1, false, null)], [0]);
  assert.deepEqual([...clickInOrder(order, new Set([3]), 2, true, 0)].sort(), [0, 2, 3]);
});

test("captions and validation", () => {
  assert.equal(moveCaption(4, 4), "page 5");
  assert.equal(moveCaption(4, 0), "page 5, now at position 1");
  assert.equal(isPermutation([1, 0, 2], 3), true);
  assert.equal(isPermutation([1, 1, 2], 3), false);
});

test("a duplex scan is collated and saved in the new order", async () => {
  // Scanned fronts 1,3,5 then backs 6,4,2 (stack flipped).
  const bytes = await makeSamplePdf({ sizes: Array.from({ length: 6 }, () => [300, 400] as [number, number]) });
  const scanned = [0, 2, 4, 5, 3, 1];
  const collated = interleaveHalves(scanned, true);
  assert.deepEqual(collated, [0, 1, 2, 3, 4, 5]);
  // Dragging pages 5 and 6 (selected together) to the front.
  const dragged = moveGroup([0, 1, 2, 3, 4, 5], new Set([4, 5]), 5, 0);
  assert.deepEqual(dragged, [4, 5, 0, 1, 2, 3]);
  const doc = await loadEditablePdf(bytes);
  await reorderPagesInPlace(doc, dragged);
  const out = await readWithPdfjs(await savePdf(doc));
  assert.deepEqual(out.texts, ["Page 5", "Page 6", "Page 1", "Page 2", "Page 3", "Page 4"]);
});
