import { test } from "node:test";
import assert from "node:assert/strict";
import { cropPageToVisualRect, loadEditablePdf, savePdf } from "@/features/pdf/_shared/pdf-p0-1/pdf-doc";
import { marginsToVisualRect } from "@/features/pdf/_shared/pdf-p0-1/geometry";
import { makeSamplePdf, readWithPdfjs } from "@/features/pdf/_shared/pdf-p0-1/test-helpers";
import { applyDrag, boundsToMargins, contentBounds, pagesTooSmall, ZERO_MARGINS } from "./logic";

test("dragging edges and corners changes the right margins", () => {
  assert.deepEqual(applyDrag(ZERO_MARGINS, "n", 0, 30, 600, 800), { top: 30, right: 0, bottom: 0, left: 0 });
  assert.deepEqual(applyDrag(ZERO_MARGINS, "se", -50, -40, 600, 800), { top: 0, right: 50, bottom: 40, left: 0 });
  // Dragging outward past the page edge stops at 0.
  assert.deepEqual(applyDrag({ top: 10, right: 0, bottom: 0, left: 0 }, "n", 0, -50, 600, 800), ZERO_MARGINS);
  // The area can't shrink below the minimum.
  assert.equal(applyDrag(ZERO_MARGINS, "w", 1000, 0, 600, 800).left, 580);
});

test("moving keeps the size and stays on the page", () => {
  const m = { top: 100, right: 100, bottom: 100, left: 100 };
  assert.deepEqual(applyDrag(m, "move", 30, -20, 600, 800), { top: 80, right: 70, bottom: 120, left: 130 });
  assert.deepEqual(applyDrag(m, "move", 500, 500, 600, 800), { top: 200, right: 0, bottom: 0, left: 200 });
});

test("finds the printed area of a rendering", () => {
  const w = 10;
  const h = 8;
  const data = new Uint8ClampedArray(w * h * 4).fill(255);
  const ink = (x: number, y: number) => data.set([0, 0, 0, 255], (y * w + x) * 4);
  ink(2, 3);
  ink(6, 5);
  assert.deepEqual(contentBounds(data, w, h), { x0: 2, y0: 3, x1: 7, y1: 6 });
  assert.equal(contentBounds(new Uint8ClampedArray(16).fill(255), 2, 2), null);
  // 10×8 px rendering of a 100×80 pt page, 1 pt padding.
  assert.deepEqual(boundsToMargins({ x0: 2, y0: 3, x1: 7, y1: 6 }, w, h, 100, 80, 1), { left: 19, top: 29, right: 29, bottom: 19 });
});

test("reports pages that are too small", () => {
  const sizes = [
    { width: 600, height: 800 },
    { width: 200, height: 200 },
  ];
  assert.deepEqual(pagesTooSmall(sizes, { top: 95, right: 95, bottom: 95, left: 95 }, [0, 1]), [2]);
});

test("cropping by margins on a rotated page", async () => {
  const doc = await loadEditablePdf(await makeSamplePdf({ sizes: [[600, 800]], rotations: [270] }));
  const rect = marginsToVisualRect(800, 600, { top: 50, right: 100, bottom: 0, left: 0 });
  assert.ok(rect);
  cropPageToVisualRect(doc.getPage(0), rect, { mediaBox: false });
  const r = await readWithPdfjs(await savePdf(doc));
  assert.deepEqual(r.sizes[0], [700, 550]);
});
