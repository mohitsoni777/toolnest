import { test } from "node:test";
import assert from "node:assert/strict";
import { fitView, panBy, pixelAt, rotatedSize, stepZoom, toHex, toImage, toStage, turn, visibleRange, zoomAt, zoomLabel, type View } from "./logic";

const close = (a: number, b: number) => Math.abs(a - b) < 1e-9;

test("fit shows the whole image and never enlarges past the limit", () => {
  const v = fitView(4000, 3000, 0, 816, 616);
  assert.ok(close(v.zoom, 0.2));
  assert.equal(v.cx, 2000);
  assert.equal(v.cy, 1500);
  // Rotated a quarter turn the long side is vertical.
  assert.ok(close(fitView(4000, 3000, 1, 816, 616).zoom, 0.15));
  assert.equal(fitView(100, 50, 0, 816, 616, 1).zoom, 1);
  assert.deepEqual(rotatedSize(4000, 3000, 3), { w: 3000, h: 4000 });
});

test("stage and image coordinates round-trip at every rotation", () => {
  for (const rot of [0, 1, 2, 3] as const) {
    const v: View = { zoom: 2.5, cx: 310, cy: 120, rot };
    const s = toStage(v, 800, 600, 45, 77);
    const p = toImage(v, 800, 600, s.x, s.y);
    assert.ok(close(p.x, 45) && close(p.y, 77), `rot ${rot}`);
  }
  // The center of the stage is the view center.
  const c = toImage({ zoom: 3, cx: 10, cy: 20, rot: 1 }, 800, 600, 400, 300);
  assert.ok(close(c.x, 10) && close(c.y, 20));
});

test("a quarter turn clockwise maps image right to screen down", () => {
  const v: View = { zoom: 1, cx: 0, cy: 0, rot: 1 };
  const s = toStage(v, 0, 0, 10, 0);
  assert.ok(close(s.x, 0) && close(s.y, 10));
});

test("zooming keeps the point under the cursor fixed", () => {
  for (const rot of [0, 1, 2, 3] as const) {
    const v: View = { zoom: 0.5, cx: 1000, cy: 700, rot };
    const before = toImage(v, 900, 500, 120, 340);
    const z = zoomAt(v, 900, 500, 120, 340, 4);
    const after = toImage(z, 900, 500, 120, 340);
    assert.equal(z.zoom, 4);
    assert.ok(close(before.x, after.x) && close(before.y, after.y), `rot ${rot}`);
  }
});

test("dragging moves the image with the pointer", () => {
  for (const rot of [0, 1, 2, 3] as const) {
    const v: View = { zoom: 2, cx: 50, cy: 50, rot };
    const p = toStage(v, 400, 400, 60, 70);
    const moved = panBy(v, 30, -12);
    const q = toStage(moved, 400, 400, 60, 70);
    assert.ok(close(q.x - p.x, 30) && close(q.y - p.y, -12), `rot ${rot}`);
  }
});

test("zoom steps, labels, pixels and colors", () => {
  assert.equal(stepZoom(1, 1), 1.5);
  assert.equal(stepZoom(1, -1), 2 / 3);
  assert.equal(stepZoom(0.3, 1), 1 / 3);
  assert.equal(stepZoom(64, 1), 64);
  assert.equal(zoomLabel(0.25), "25%");
  assert.equal(zoomLabel(16), "1,600%");
  assert.equal(zoomLabel(0.05), "5%");
  assert.equal(turn(0, -1), 3);
  assert.equal(turn(3, 1), 0);
  const v: View = { zoom: 10, cx: 5, cy: 5, rot: 0 };
  assert.deepEqual(pixelAt(v, 100, 100, 55, 41, 10, 10), { x: 5, y: 4 });
  assert.equal(pixelAt(v, 100, 100, 101, 50, 10, 10), null);
  assert.deepEqual(visibleRange(v, 100, 100, 10, 10), { x0: 0, x1: 10, y0: 0, y1: 10 });
  assert.deepEqual(visibleRange({ zoom: 20, cx: 5, cy: 5, rot: 0 }, 100, 100, 10, 10), { x0: 2, x1: 8, y0: 2, y1: 8 });
  assert.equal(toHex(255, 128, 0), "#FF8000");
});
