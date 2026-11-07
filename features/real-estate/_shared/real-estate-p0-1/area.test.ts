import { test } from "node:test";
import assert from "node:assert/strict";
import { AREA_UNITS, BIGHA_PRESETS, bighaSqft, convertArea, sqmPerUnit, toSqft } from "./area";

const close = (a: number | null, b: number, tol = 1e-6) => {
  assert.ok(a !== null && Math.abs(a - b) <= tol, `${a} is not within ${tol} of ${b}`);
};

test("standard conversions", () => {
  close(convertArea(1, "acre", "ft2", null), 43_560, 1e-6);
  close(convertArea(1, "ha", "m2", null), 10_000, 1e-6);
  close(convertArea(1, "m2", "ft2", null), 10.763910417, 1e-6);
  close(convertArea(1, "yd2", "ft2", null), 9, 1e-9);
  close(convertArea(1, "ha", "acre", null), 2.4710538, 1e-6);
  close(convertArea(100, "ft2", "ft2", null), 100, 1e-12);
});

test("Indian units", () => {
  close(convertArea(1, "guntha", "ft2", null), 1089, 1e-6);
  close(convertArea(1, "cent", "ft2", null), 435.6, 1e-6);
  close(convertArea(1, "ground", "ft2", null), 2400, 1e-6);
  close(convertArea(1, "kanal", "ft2", null), 5445, 1e-6);
  close(convertArea(1, "marla", "ft2", null), 272.25, 1e-6);
  close(convertArea(1, "ankanam", "ft2", null), 72, 1e-9);
  close(convertArea(40, "guntha", "acre", null), 1, 1e-9);
});

test("bigha depends on the chosen size", () => {
  close(convertArea(1, "bigha", "ft2", 27_225), 27_225, 1e-9);
  close(convertArea(1, "bigha", "acre", 27_225), 0.625, 1e-9);
  close(convertArea(1, "bigha", "ft2", 14_400), 14_400, 1e-9);
  close(toSqft(2, "bigha", 17_424), 34_848, 1e-9);
  assert.equal(convertArea(1, "bigha", "ft2", null), null);
  assert.equal(convertArea(1, "ft2", "bigha", null), null);
  close(convertArea(27_225, "ft2", "bigha", 27_225), 1, 1e-12);
});

test("bigha presets", () => {
  assert.equal(bighaSqft("pucca", null), 27_225);
  assert.equal(bighaSqft("gujarat", null), 17_424);
  assert.equal(bighaSqft("custom", 5_000), 5_000);
  assert.equal(bighaSqft("custom", null), null);
  assert.equal(bighaSqft("custom", 0), null);
  assert.equal(BIGHA_PRESETS[BIGHA_PRESETS.length - 1].value, "custom");
});

test("unknown units return null and ids are unique", () => {
  assert.equal(sqmPerUnit("nope", null), null);
  assert.equal(new Set(AREA_UNITS.map((u) => u.id)).size, AREA_UNITS.length);
});

test("converting to the same unit returns the value exactly", () => {
  assert.equal(convertArea(1500, "ft2", "ft2", null), 1500);
  assert.equal(convertArea(0.1 + 0.2, "acre", "acre", null), 0.1 + 0.2);
  assert.equal(convertArea(3, "bigha", "bigha", null), 3);
  assert.equal(convertArea(3, "nope", "nope", null), null);
});
