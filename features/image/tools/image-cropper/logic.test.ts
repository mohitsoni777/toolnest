import { test } from "node:test";
import assert from "node:assert/strict";
import { SOCIAL_PRESETS, findPreset, isSideways, maxCropSize, normalizeAngle, outputSize, presetAspect, resizeCrop, rotateSize } from "./logic";

test("rotated bounding boxes", () => {
  assert.deepEqual(rotateSize(400, 300, 0), { width: 400, height: 300 });
  assert.deepEqual(rotateSize(400, 300, 90), { width: 300, height: 400 });
  assert.deepEqual(rotateSize(400, 300, -270), { width: 300, height: 400 });
  assert.deepEqual(rotateSize(400, 300, 180), { width: 400, height: 300 });
  const r = rotateSize(100, 100, 45);
  assert.ok(Math.abs(r.width - 141.421) < 0.01 && Math.abs(r.height - 141.421) < 0.01);
});

test("preset aspect ratios", () => {
  const custom: [number, number] = [7, 5];
  assert.equal(presetAspect(findPreset("free"), 4000, 3000, 0, custom), null);
  assert.equal(presetAspect(findPreset("original"), 4000, 3000, 0, custom), 4 / 3);
  assert.equal(presetAspect(findPreset("original"), 4000, 3000, 90, custom), 3 / 4);
  assert.equal(presetAspect(findPreset("custom"), 4000, 3000, 0, custom), 7 / 5);
  assert.equal(presetAspect(findPreset("custom"), 4000, 3000, 0, [0, 5]), null);
  assert.equal(presetAspect(findPreset("16:9"), 1, 1, 0, custom), 16 / 9);
  assert.equal(presetAspect(findPreset("circle"), 1, 1, 0, custom), 1);
  assert.equal(findPreset("nope").id, "free");
  assert.equal(isSideways(-90), true);
  assert.equal(isSideways(44), false);
});

test("social presets match their target sizes", () => {
  for (const p of SOCIAL_PRESETS) {
    assert.ok(p.target && p.ratio);
    assert.ok(Math.abs(p.ratio[0] / p.ratio[1] - p.target.width / p.target.height) < 0.005, p.id);
  }
});

test("dragging a handle resizes the centered box symmetrically", () => {
  const max = { width: 800, height: 500 };
  const start = { width: 300, height: 200 };
  assert.deepEqual(resizeCrop(start, "e", 20, 0, max), { width: 340, height: 200 });
  assert.deepEqual(resizeCrop(start, "w", 20, 0, max), { width: 260, height: 200 });
  assert.deepEqual(resizeCrop(start, "se", 10, 15, max), { width: 320, height: 230 });
  assert.deepEqual(resizeCrop(start, "n", 0, -500, max), { width: 300, height: 500 }, "limited by the max height");
  assert.deepEqual(resizeCrop(start, "nw", 400, 400, max), { width: 24, height: 24 }, "never smaller than the minimum");
});

test("the crop box can't exceed the stage or the zoomed photo", () => {
  assert.deepEqual(maxCropSize({ width: 600, height: 400 }, { width: 600, height: 300 }, 1, 0), { width: 600, height: 300 });
  assert.deepEqual(maxCropSize({ width: 600, height: 400 }, { width: 600, height: 300 }, 2, 0), { width: 600, height: 400 });
  assert.deepEqual(maxCropSize({ width: 600, height: 400 }, { width: 600, height: 300 }, 1, 90), { width: 300, height: 400 });
});

test("output size and angles", () => {
  assert.deepEqual(outputSize({ width: 2400, height: 3000 }, { width: 1080, height: 1350 }, true), { width: 1080, height: 1350, upscaled: false });
  assert.deepEqual(outputSize({ width: 800, height: 1000 }, { width: 1080, height: 1350 }, true), { width: 1080, height: 1350, upscaled: true });
  assert.deepEqual(outputSize({ width: 800.4, height: 1000 }, { width: 1080, height: 1350 }, false), { width: 800, height: 1000, upscaled: false });
  assert.equal(normalizeAngle(270), -90);
  assert.equal(normalizeAngle(-190), 170);
  assert.equal(normalizeAngle(360), 0);
});
