import { test } from "node:test";
import assert from "node:assert/strict";
import { targetSize } from "./logic";

const base = { mode: "pixels" as const, width: null, height: null, keepRatio: true, percent: 100 };

test("width only keeps the ratio", () => {
  assert.deepEqual(targetSize(4000, 3000, { ...base, width: 1200 }), { width: 1200, height: 900 });
});

test("both sides with ratio fits inside the box", () => {
  assert.deepEqual(targetSize(4000, 3000, { ...base, width: 1000, height: 1000 }), { width: 1000, height: 750 });
});

test("without ratio uses exact size", () => {
  assert.deepEqual(targetSize(4000, 3000, { ...base, keepRatio: false, width: 500, height: 500 }), { width: 500, height: 500 });
});

test("percent mode", () => {
  assert.deepEqual(targetSize(1000, 600, { ...base, mode: "percent", percent: 25 }), { width: 250, height: 150 });
});

test("rejects huge outputs", () => {
  assert.throws(() => targetSize(1000, 1000, { ...base, mode: "percent", percent: 2000 }));
});
