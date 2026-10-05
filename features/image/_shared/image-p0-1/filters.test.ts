import { test } from "node:test";
import assert from "node:assert/strict";
import {
  applyLut,
  boxBlur,
  boxesForGauss,
  gaussianBlur,
  gaussianKernel,
  hasTransparency,
  histogramStats,
  lumaHistogram,
  makeLut,
  percentile,
  sharpen3x3,
  unsharpMask,
} from "./filters";

/** w×h image filled with one RGBA color. */
function solid(w: number, h: number, rgba: [number, number, number, number]): Uint8ClampedArray {
  const px = new Uint8ClampedArray(w * h * 4);
  for (let i = 0; i < px.length; i += 4) px.set(rgba, i);
  return px;
}

/** Gray value of pixel (x, y). */
const at = (px: Uint8ClampedArray, w: number, x: number, y: number) => px[(y * w + x) * 4];

test("lookup tables round, clamp and leave alpha alone", () => {
  const lut = makeLut((v) => v * 2);
  assert.equal(lut[100], 200);
  assert.equal(lut[200], 255);
  const px = new Uint8ClampedArray([10, 20, 30, 40]);
  applyLut(px, lut);
  assert.deepEqual([...px], [20, 40, 60, 40]);
});

test("transparency detection", () => {
  assert.equal(hasTransparency(solid(2, 2, [1, 2, 3, 255])), false);
  const px = solid(2, 2, [1, 2, 3, 255]);
  px[7] = 254;
  assert.equal(hasTransparency(px), true);
});

test("histogram, stats and percentiles", () => {
  const px = new Uint8ClampedArray([0, 0, 0, 255, 255, 255, 255, 255, 128, 128, 128, 255, 9, 9, 9, 0]);
  const hist = lumaHistogram(px);
  assert.equal(hist[0], 1);
  assert.equal(hist[255], 1);
  assert.equal(hist[128], 1);
  assert.equal(hist[9], 0, "transparent pixels are skipped");
  const s = histogramStats(hist);
  assert.equal(s.count, 3);
  assert.ok(Math.abs(s.mean - 127.667) < 0.01);
  assert.ok(Math.abs(s.clippedLow - 33.333) < 0.01);
  assert.equal(percentile(hist, 0), 0);
  assert.equal(percentile(hist, 0.5), 128);
  assert.equal(percentile(hist, 1), 255);
});

test("box sizes approximate a Gaussian's variance", () => {
  for (const sigma of [3, 5, 12, 40]) {
    const sizes = boxesForGauss(sigma, 3);
    assert.equal(sizes.length, 3);
    assert.ok(sizes.every((s) => s % 2 === 1));
    const variance = sizes.reduce((v, s) => v + (s * s - 1) / 12, 0);
    assert.ok(Math.abs(variance - sigma * sigma) / (sigma * sigma) < 0.12, `sigma ${sigma}: variance ${variance}`);
  }
  const { k, r } = gaussianKernel(1);
  assert.equal(r, 3);
  assert.ok(Math.abs(k.reduce((a, b) => a + b, 0) - 1) < 1e-6);
});

test("blurs keep flat images flat and smooth a hard edge", () => {
  const flat = solid(9, 9, [90, 120, 150, 255]);
  gaussianBlur(flat, 9, 9, 4);
  assert.deepEqual([...flat.slice(0, 4)], [90, 120, 150, 255]);

  // Left half black, right half white.
  const w = 20;
  const h = 4;
  const make = () => {
    const px = solid(w, h, [0, 0, 0, 255]);
    for (let y = 0; y < h; y++) for (let x = w / 2; x < w; x++) px.set([255, 255, 255, 255], (y * w + x) * 4);
    return px;
  };
  const g = make();
  gaussianBlur(g, w, h, 1.5);
  assert.equal(at(g, w, 0, 1), 0, "far from the edge stays black");
  assert.equal(at(g, w, w - 1, 1), 255, "far from the edge stays white");
  assert.ok(at(g, w, 9, 1) > 40 && at(g, w, 9, 1) < 128, "just left of the edge turns gray");
  assert.ok(at(g, w, 10, 1) > 128 && at(g, w, 10, 1) < 215, "just right of the edge turns gray");

  const b = make();
  boxBlur(b, w, h, 2);
  // A 5-wide mean around x=9 covers 7..11: two white pixels of five.
  assert.equal(at(b, w, 9, 0), 102);
});

test("blurring transparent images does not darken edges", () => {
  // Red opaque pixel next to fully transparent black pixels.
  const w = 5;
  const px = new Uint8ClampedArray(w * 4);
  px.set([255, 0, 0, 255], 8);
  boxBlur(px, w, 1, 1);
  // Neighbours become partly transparent but keep a pure red color.
  assert.equal(px[4], 255);
  assert.ok(px[7] > 0 && px[7] < 255);
});

test("sharpening increases contrast across an edge and leaves flat areas", () => {
  const w = 6;
  const px = new Uint8ClampedArray(w * 4);
  [100, 100, 100, 150, 150, 150].forEach((v, x) => px.set([v, v, v, 255], x * 4));
  const k = new Uint8ClampedArray(px);
  sharpen3x3(k, w, 1, 1);
  assert.equal(k[0], 100);
  assert.equal(k[2 * 4], 50, "dark side of the edge gets darker: 5·100 − (100 + 100 + 100 + 150)");
  assert.equal(k[3 * 4], 200, "light side gets lighter");

  const u = new Uint8ClampedArray(px);
  unsharpMask(u, w, 1, 1, 1, 0);
  assert.ok(u[2 * 4] < 100 && u[3 * 4] > 150);
  assert.equal(u[0], 100);

  const t = new Uint8ClampedArray(px);
  unsharpMask(t, w, 1, 1, 1, 255);
  assert.deepEqual([...t], [...px], "a threshold above every difference changes nothing");
});
