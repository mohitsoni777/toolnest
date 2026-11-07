import { test } from "node:test";
import assert from "node:assert/strict";
import { inflationPath, powerLossPct, timePoints } from "./logic";

const close = (a: number, b: number, tol = 0.01) => assert.ok(Math.abs(a - b) <= tol, `${a} vs ${b}`);

test("time points include the exact end", () => {
  assert.deepEqual(timePoints(3), [0, 1, 2, 3]);
  assert.deepEqual(timePoints(2.5), [0, 1, 2, 2.5]);
  assert.deepEqual(timePoints(0.5), [0, 0.5]);
  assert.deepEqual(timePoints(0), [0]);
});

test("$10,000 at 3% inflation for 10 years", () => {
  const path = inflationPath(10_000, 3, 10);
  assert.equal(path.length, 11);
  close(path[0].cost, 10_000);
  close(path[10].cost, 13_439.16);
  close(path[10].power, 7440.94);
  close(path[10].cumulativePct, 34.3916, 0.001);
  close(powerLossPct(3, 10), 25.5906, 0.001);
});

test("negative inflation raises buying power", () => {
  assert.ok(powerLossPct(-2, 5) < 0);
  const path = inflationPath(1000, -2, 5);
  assert.ok(path[5].cost < 1000 && path[5].power > 1000);
});
