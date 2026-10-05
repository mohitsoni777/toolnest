import { test } from "node:test";
import assert from "node:assert/strict";
import { filmCurve, grayValue, hashNoise, otsuThreshold, processMono, toBlackWhite, toneRgb, type MonoSettings } from "./logic";

const base: MonoSettings = { style: "gray", method: "luminance", contrast: 0, threshold: 128, autoThreshold: false, dither: "none", grain: 0, tone: "neutral" };

test("gray conversions", () => {
  assert.ok(Math.abs(grayValue(255, 0, 0, "luminance") - 54.213) < 0.01);
  assert.ok(Math.abs(grayValue(255, 0, 0, "luma601") - 76.245) < 0.01);
  assert.equal(grayValue(255, 0, 0, "lightness"), 127.5);
  assert.equal(grayValue(30, 60, 90, "average"), 60);
  assert.equal(grayValue(0, 0, 255, "red"), 0, "a red filter darkens blue skies");
  assert.equal(grayValue(0, 255, 0, "infrared"), 255, "infrared makes foliage glow (clamped)");
  assert.equal(grayValue(255, 0, 255, "infrared"), 0);
});

test("Otsu splits two groups of tones in the middle", () => {
  const hist = new Array(256).fill(0);
  hist[50] = 100;
  hist[200] = 100;
  const t = otsuThreshold(hist);
  assert.equal(t, 126);
  assert.ok(50 < t && t <= 200);
  assert.equal(otsuThreshold(new Array(256).fill(0)), 128);
  // Unequal groups still separate the two clusters.
  const h2 = new Array(256).fill(0);
  for (let v = 20; v < 60; v++) h2[v] = 5;
  for (let v = 170; v < 230; v++) h2[v] = 2;
  const t2 = otsuThreshold(h2);
  assert.ok(t2 > 59 && t2 <= 170, `t2=${t2}`);
});

test("black and white with and without dithering", () => {
  assert.deepEqual([...toBlackWhite(new Uint8ClampedArray([100, 127, 128, 200]), 4, 1, 128, "none")], [0, 0, 255, 255]);
  const gray = new Uint8ClampedArray(16).fill(128);
  const ordered = toBlackWhite(gray, 4, 4, 128, "ordered");
  assert.equal(ordered.filter((v) => v === 255).length, 8, "50% gray becomes half white pixels");
  const fs = toBlackWhite(new Uint8ClampedArray(64).fill(128), 8, 8, 128, "floyd");
  const whites = fs.filter((v) => v === 255).length;
  assert.ok(whites >= 28 && whites <= 36, `whites=${whites}`);
  assert.equal(toBlackWhite(new Uint8ClampedArray(9).fill(0), 3, 3, 128, "floyd").filter((v) => v).length, 0);
  assert.equal(toBlackWhite(new Uint8ClampedArray(9).fill(255), 3, 3, 128, "floyd").filter((v) => v === 255).length, 9);
  // A lower threshold makes dithered output lighter.
  const lighter = toBlackWhite(new Uint8ClampedArray(64).fill(128), 8, 8, 64, "floyd").filter((v) => v === 255).length;
  assert.ok(lighter > whites);
});

test("film curve and toning keep black, white and mid-gray", () => {
  assert.equal(filmCurve(0), 0);
  assert.equal(filmCurve(255), 255);
  assert.equal(filmCurve(127.5), 127.5);
  assert.ok(filmCurve(64) < 64 && filmCurve(192) > 192);
  assert.deepEqual(toneRgb(0, "warm"), [0, 0, 0]);
  assert.deepEqual(toneRgb(255, "cool"), [255, 255, 255]);
  const [r, g, b] = toneRgb(128, "warm");
  assert.ok(r > g && g > b);
  assert.deepEqual(toneRgb(90, "neutral"), [90, 90, 90]);
});

test("grain noise is deterministic, bounded and centered", () => {
  assert.equal(hashNoise(12, 34), hashNoise(12, 34));
  assert.notEqual(hashNoise(12, 34), hashNoise(13, 34));
  let sum = 0;
  for (let y = 0; y < 100; y++)
    for (let x = 0; x < 100; x++) {
      const n = hashNoise(x, y);
      assert.ok(n >= -1 && n < 1);
      sum += n;
    }
  assert.ok(Math.abs(sum / 10000) < 0.03);
});

test("processMono converts in place and keeps alpha", () => {
  const px = new Uint8ClampedArray([255, 0, 0, 200, 0, 0, 0, 255]);
  processMono(px, 2, 1, base);
  assert.deepEqual([...px], [54, 54, 54, 200, 0, 0, 0, 255]);

  // Black & white with an automatic threshold.
  const two = new Uint8ClampedArray([40, 40, 40, 255, 220, 220, 220, 255]);
  const t = processMono(two, 2, 1, { ...base, style: "bw", autoThreshold: true });
  assert.ok(t !== null && t > 40 && t <= 220);
  assert.deepEqual([...two], [0, 0, 0, 255, 255, 255, 255, 255]);

  // Film grain shrinks with the preview scale; at scale 0 only the curve applies.
  const flat = () => new Uint8ClampedArray(new Array(64).fill(0).flatMap(() => [100, 100, 100, 255]));
  const noGrain = flat();
  processMono(noGrain, 8, 8, { ...base, style: "film", grain: 100 }, 0);
  const expected = Math.round(filmCurve(100));
  assert.ok([...noGrain].every((v, i) => (i % 4 === 3 ? v === 255 : v === expected)));
  const grainy = flat();
  processMono(grainy, 8, 8, { ...base, style: "film", grain: 100 }, 1);
  assert.ok(new Set([...grainy].filter((_, i) => i % 4 === 0)).size > 5);
});

test("contrast is applied to the gray values", () => {
  const px = new Uint8ClampedArray([200, 200, 200, 255]);
  processMono(px, 1, 1, { ...base, contrast: 100 });
  assert.equal(px[0], 255);
  const low = new Uint8ClampedArray([200, 200, 200, 255]);
  processMono(low, 1, 1, { ...base, contrast: -100 });
  assert.equal(low[0], 128);
});
