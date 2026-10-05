import { test } from "node:test";
import assert from "node:assert/strict";
import { detailRadius, kernelFor, sharpenPixels, type SharpenSettings } from "./logic";

const base: SharpenSettings = { method: "usm", amount: 100, radius: 1, threshold: 0, detail: 0 };

/** One row of gray pixels. */
const row = (values: number[]) => {
  const px = new Uint8ClampedArray(values.length * 4);
  values.forEach((v, i) => px.set([v, v, v, 255], i * 4));
  return px;
};
const reds = (px: Uint8ClampedArray) => [...px].filter((_, i) => i % 4 === 0);
const edge = [100, 100, 100, 100, 150, 150, 150, 150];

test("zero amount and zero detail change nothing", () => {
  const px = row(edge);
  sharpenPixels(px, 8, 1, { ...base, amount: 0 }, 1, 8, 1);
  assert.deepEqual(reds(px), edge);
});

test("unsharp mask adds contrast on both sides of an edge", () => {
  const px = row(edge);
  sharpenPixels(px, 8, 1, base, 1, 8, 1);
  const r = reds(px);
  assert.ok(r[3] < 100, `dark side ${r[3]}`);
  assert.ok(r[4] > 150, `light side ${r[4]}`);
  assert.equal(r[0], 100, "flat areas far from the edge stay the same");
});

test("threshold protects small differences", () => {
  const px = row(edge);
  sharpenPixels(px, 8, 1, { ...base, threshold: 60 }, 1, 8, 1);
  assert.deepEqual(reds(px), edge);
});

test("kernel method matches the classic sharpen kernel", () => {
  const px = row(edge);
  sharpenPixels(px, 8, 1, { ...base, method: "kernel" }, 1, 8, 1);
  // 5·100 − (100 + 100 + 100 + 150) = 50 and 5·150 − (150 + 150 + 100 + 150) = 200.
  assert.deepEqual(reds(px), [100, 100, 100, 50, 200, 150, 150, 150]);
  assert.deepEqual(kernelFor(100), [
    [0, -1, 0],
    [-1, 5, -1],
    [0, -1, 0],
  ]);
  assert.equal(kernelFor(50)[1][1], 3);
});

test("detail enhancement uses a wide radius tied to the image size", () => {
  assert.equal(detailRadius(4000, 3000), 40);
  assert.equal(detailRadius(200, 100), 4);
  const values = [...new Array(30).fill(90), ...new Array(30).fill(160)];
  const px = row(values);
  sharpenPixels(px, 60, 1, { ...base, amount: 0, detail: 100 }, 1, 400, 1);
  const r = reds(px);
  // Local contrast grows over a wide band either side of the edge.
  assert.ok(r[25] < 90 && r[34] > 160, `${r[25]} / ${r[34]}`);
});
