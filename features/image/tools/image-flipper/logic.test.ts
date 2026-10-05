import { test } from "node:test";
import assert from "node:assert/strict";
import { flipMatrix, flipPixels, mapPoint } from "./logic";

// 3×2 image with pixel values 1..6 in the red channel.
const px = new Uint8ClampedArray([1, 0, 0, 255, 2, 0, 0, 255, 3, 0, 0, 255, 4, 0, 0, 255, 5, 0, 0, 255, 6, 0, 0, 255]);
const reds = (a: Uint8ClampedArray) => [...a].filter((_, i) => i % 4 === 0);

test("horizontal flip mirrors each row", () => {
  assert.deepEqual(reds(flipPixels(px, 3, 2, "horizontal")), [3, 2, 1, 6, 5, 4]);
});

test("vertical flip swaps the rows", () => {
  assert.deepEqual(reds(flipPixels(px, 3, 2, "vertical")), [4, 5, 6, 1, 2, 3]);
});

test("flipping both ways equals a 180° turn", () => {
  assert.deepEqual(reds(flipPixels(px, 3, 2, "both")), [6, 5, 4, 3, 2, 1]);
});

test("flipping twice restores the image", () => {
  for (const m of ["horizontal", "vertical", "both"] as const) {
    assert.deepEqual([...flipPixels(flipPixels(px, 3, 2, m), 3, 2, m)], [...px]);
  }
});

test("canvas matrices map the image onto itself", () => {
  // Pixel (0,0) occupies the square from (0,0) to (1,1); after a horizontal flip of a 3-wide image
  // its corners land at x = 3 and x = 2, i.e. it becomes the last pixel of the row.
  const h = flipMatrix("horizontal", 3, 2);
  assert.deepEqual(mapPoint(h, 0, 0), { x: 3, y: 0 });
  assert.deepEqual(mapPoint(h, 1, 1), { x: 2, y: 1 });
  const v = flipMatrix("vertical", 3, 2);
  assert.deepEqual(mapPoint(v, 0, 0), { x: 0, y: 2 });
  const b = flipMatrix("both", 3, 2);
  assert.deepEqual(mapPoint(b, 3, 2), { x: 0, y: 0 });
});
