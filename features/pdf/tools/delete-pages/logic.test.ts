import { test } from "node:test";
import assert from "node:assert/strict";
import { deletePagesInPlace, loadEditablePdf, removeUnusedObjects, savePdf } from "@/features/pdf/_shared/pdf-p0-1/pdf-doc";
import { makeSamplePdf, readWithPdfjs } from "@/features/pdf/_shared/pdf-p0-1/test-helpers";
import { deleteProblem, deleteSummary, keptPages } from "./logic";

test("lists the pages that remain", () => {
  assert.deepEqual(keptPages(5, [0, 3]), [2, 3, 5]);
  assert.deepEqual(keptPages(3, []), [1, 2, 3]);
});

test("refuses empty and all-page deletions", () => {
  assert.match(deleteProblem(0, 4) ?? "", /Click the pages/);
  assert.match(deleteProblem(4, 4) ?? "", /every page/);
  assert.equal(deleteProblem(2, 4), null);
});

test("summary wording", () => {
  assert.equal(deleteSummary(1, 2), "Removes 1 page · 1 page remains");
  assert.equal(deleteSummary(3, 12), "Removes 3 pages · 9 pages remain");
});

test("deleting pages produces a smaller, valid PDF", async () => {
  const sizes: [number, number][] = Array.from({ length: 6 }, () => [400, 500]);
  const bytes = await makeSamplePdf({ sizes, title: "Minutes" });
  const doc = await loadEditablePdf(bytes);
  deletePagesInPlace(doc, [1, 2, 4]);
  await removeUnusedObjects(doc);
  const out = await savePdf(doc);
  const r = await readWithPdfjs(out);
  assert.deepEqual(r.texts, ["Page 1", "Page 4", "Page 6"]);
  assert.equal(r.info.Title, "Minutes");
  assert.ok(out.length < bytes.length + 2000);
});
