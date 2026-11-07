import { test } from "node:test";
import assert from "node:assert/strict";
import {
  describePageSize,
  marginsToVisualRect,
  normRotation,
  originForBoundsCorner,
  originForCenteredBox,
  paperName,
  pdfToVisual,
  rotatedBounds,
  visualRectToPdfBox,
  visualSize,
  visualToPdf,
  type Box,
  type Rotation,
} from "./geometry";

const near = (a: number, b: number, eps = 1e-6) => assert.ok(Math.abs(a - b) < eps, `${a} ≈ ${b}`);
const box: Box = { x: 10, y: 20, width: 600, height: 800 };

test("normalizes rotations", () => {
  assert.equal(normRotation(-90), 270);
  assert.equal(normRotation(450), 90);
  assert.equal(normRotation(89), 90);
  assert.equal(normRotation(Number.NaN), 0);
});

test("visual bottom-left maps to the right PDF corner for each rotation", () => {
  // Readers rotate clockwise: at 90° the PDF bottom-right corner appears at the visual bottom-left.
  assert.deepEqual(visualToPdf(0, 0, box, 0), { x: 10, y: 20 });
  assert.deepEqual(visualToPdf(0, 0, box, 90), { x: 610, y: 20 });
  assert.deepEqual(visualToPdf(0, 0, box, 180), { x: 610, y: 820 });
  assert.deepEqual(visualToPdf(0, 0, box, 270), { x: 10, y: 820 });
  assert.deepEqual(visualSize(box, 90), { width: 800, height: 600 });
});

test("visual and PDF coordinates round-trip", () => {
  for (const rot of [0, 90, 180, 270] as Rotation[]) {
    const p = visualToPdf(123, 45, box, rot);
    const v = pdfToVisual(p.x, p.y, box, rot);
    near(v.u, 123);
    near(v.v, 45);
  }
});

test("a visual crop rectangle becomes the matching PDF box", () => {
  // Rotated 90°: visual top strip (v from 500 to 600 of 600) = PDF left strip (x 10..110).
  const r = visualRectToPdfBox({ x: 0, y: 500, width: 800, height: 100 }, box, 90);
  assert.deepEqual(r, { x: 10, y: 20, width: 100, height: 800 });
});

test("margins leave the inner rectangle or null", () => {
  assert.deepEqual(marginsToVisualRect(600, 800, { top: 10, right: 20, bottom: 30, left: 40 }), { x: 40, y: 30, width: 540, height: 760 });
  assert.equal(marginsToVisualRect(100, 100, { top: 60, right: 0, bottom: 60, left: 0 }), null);
});

test("rotated bounds and centered origins", () => {
  const b = rotatedBounds(100, 50, 90);
  near(b.width, 50);
  near(b.height, 100);
  const o = originForCenteredBox(100, 50, 0, 300, 400);
  assert.deepEqual(o, { x: 250, y: 375 });
  // Rotated 90° CCW around the origin, the box spans x in [o.x-50, o.x] and y in [o.y, o.y+100].
  const r = originForCenteredBox(100, 50, 90, 300, 400);
  near(r.x, 325);
  near(r.y, 350);
  const c = originForBoundsCorner(100, 50, 90, 0, 0);
  near(c.x, 50);
  near(c.y, 0);
});

test("recognizes paper sizes", () => {
  assert.equal(paperName(595.28, 841.89), "A4");
  assert.equal(paperName(792, 612), "Letter");
  assert.equal(paperName(500, 500), null);
  assert.equal(describePageSize(595.28, 841.89), "A4 portrait · 210 × 297 mm");
});
