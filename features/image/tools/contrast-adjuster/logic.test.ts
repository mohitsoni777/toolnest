import { test } from "node:test";
import assert from "node:assert/strict";
import { autoLevelsRange, composeLuts, contrastLut, levelsLut, mappedMean } from "./logic";

test("zero contrast is the identity", () => {
  const lut = contrastLut(0);
  for (let v = 0; v < 256; v++) assert.equal(lut[v], v);
});

test("positive contrast spreads tones away from the pivot", () => {
  const lut = contrastLut(100, 128);
  assert.equal(lut[128], 128);
  assert.equal(lut[64], 0);
  assert.equal(lut[160], 192);
  assert.equal(lut[250], 255);
  // +25% around middle gray: (200 − 127.5) × 1.25 + 127.5 = 218.1.
  assert.equal(contrastLut(25)[200], 218);
});

test("negative contrast flattens toward the pivot", () => {
  const flat = contrastLut(-100, 100);
  assert.equal(flat[0], 100);
  assert.equal(flat[255], 100);
  assert.equal(contrastLut(-50, 128)[0], 64);
});

test("levels stretch and auto range", () => {
  const lut = levelsLut(50, 200);
  assert.equal(lut[50], 0);
  assert.equal(lut[200], 255);
  assert.equal(lut[20], 0);
  assert.equal(lut[125], 128);
  assert.equal(levelsLut(9, 9)[77], 77, "empty range leaves the image alone");

  const hist = new Array(256).fill(0);
  for (let v = 60; v <= 180; v++) hist[v] = 10;
  assert.deepEqual(autoLevelsRange(hist, 0), { lo: 60, hi: 180 });
  hist[0] = 1; // a single stray black pixel is ignored with 0.5% clipping
  assert.deepEqual(autoLevelsRange(hist), { lo: 60, hi: 180 });
});

test("composition and mapped mean", () => {
  const inv = contrastLut(-200); // clamped to −100: everything becomes 127.5 → 128
  assert.equal(inv[0], 128);
  const both = composeLuts(levelsLut(50, 200), contrastLut(100, 127.5));
  assert.equal(both[125], 128);
  assert.equal(both[50], 0);
  const hist = new Array(256).fill(0);
  hist[100] = 1;
  hist[200] = 3;
  assert.equal(mappedMean(hist, levelsLut(0, 255)), 175);
  assert.equal(mappedMean(new Array(256).fill(0), levelsLut(0, 255)), 127.5);
});
