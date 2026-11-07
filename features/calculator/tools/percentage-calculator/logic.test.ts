import { test } from "node:test";
import assert from "node:assert/strict";
import { decreaseBy, increaseBy, originalBeforeChange, percentChange, percentDifference, percentOf, whatPercent, wholeFromPart } from "./logic";

test("X% of Y", () => {
  assert.equal(percentOf(15, 200), 30);
  assert.equal(percentOf(50, 80), 40);
  assert.equal(percentOf(150, 80), 120); // percentages over 100 are fine
  assert.equal(percentOf(0.5, 1000), 5);
  assert.equal(percentOf(7.5, 40), 3); // 7.5 x 40 / 100
});

test("X is what percent of Y", () => {
  assert.equal(whatPercent(30, 200), 15);
  assert.equal(whatPercent(1, 8), 12.5);
  assert.equal(whatPercent(50, 40), 125);
  assert.throws(() => whatPercent(5, 0), /can't be zero/);
});

test("percentage change uses the old value as the base", () => {
  // Relative change = (new - old) / |old|  (https://en.wikipedia.org/wiki/Relative_change)
  assert.equal(percentChange(80, 100), 25); // +25%
  assert.equal(percentChange(100, 80), -20); // -20%, not -25%
  assert.equal(percentChange(50, 75), 50);
  assert.equal(percentChange(200, 150), -25);
  assert.equal(percentChange(-50, -25), 50); // moving from -50 up to -25 is an increase
  assert.equal(percentChange(10, 10), 0);
  assert.throws(() => percentChange(0, 5), /zero/);
});

test("increase and decrease by a percentage", () => {
  assert.equal(increaseBy(200, 15), 230);
  assert.equal(decreaseBy(200, 15), 170);
  assert.equal(decreaseBy(1250, 15), 1062.5);
  assert.equal(increaseBy(80, 25), 100);
  assert.equal(decreaseBy(100, 100), 0);
  assert.equal(decreaseBy(100, 150), -50); // more than 100% off goes below zero
});

test("percentage difference is symmetric", () => {
  // |20 - 30| / ((20 + 30) / 2) = 10 / 25 = 40%
  assert.equal(percentDifference(20, 30), 40);
  assert.equal(percentDifference(30, 20), 40);
  // |10 - 20| / 15 = 66.666...%
  assert.ok(Math.abs(percentDifference(10, 20) - 66.66666666666667) < 1e-12);
  assert.equal(percentDifference(5, 5), 0);
  assert.throws(() => percentDifference(0, 0), /Both numbers are zero/);
});

test("finding the whole from a part", () => {
  assert.equal(wholeFromPart(30, 15), 200);
  assert.equal(wholeFromPart(45, 60), 75);
  assert.throws(() => wholeFromPart(5, 0), /zero/);
});

test("recovering the original value before a percentage change", () => {
  assert.equal(originalBeforeChange(230, 15, "increase"), 200);
  assert.equal(originalBeforeChange(170, 15, "decrease"), 200);
  assert.equal(originalBeforeChange(100, 25, "increase"), 80);
  assert.equal(originalBeforeChange(80, 20, "decrease"), 100);
  assert.throws(() => originalBeforeChange(0, 100, "decrease"), /100% decrease/);
});

test("a rise and fall of the same percentage do not cancel out", () => {
  const up = increaseBy(100, 25); // 125
  const back = decreaseBy(up, 25); // 93.75
  assert.equal(up, 125);
  assert.equal(back, 93.75);
  assert.equal(percentChange(up, 100), -20); // the fall needed to undo +25%
});
