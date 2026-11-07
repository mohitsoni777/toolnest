import { test } from "node:test";
import assert from "node:assert/strict";
import { evaluate, formatResult, type AngleMode } from "@/features/calculator/_shared/calculator-p0-1/expression";

function sci(expr: string, angle: AngleMode = "deg"): string {
  const r = evaluate(expr, { angle });
  return r.ok ? formatResult(r.value) : `ERROR: ${r.error}`;
}

test("trigonometry matches the standard angle table (degrees)", () => {
  // Exact values from the unit circle: sin 30 = 1/2, cos 60 = 1/2, tan 45 = 1, sin 90 = 1, cos 180 = -1.
  assert.equal(sci("sin(30)"), "0.5");
  assert.equal(sci("cos(60)"), "0.5");
  assert.equal(sci("tan(45)"), "1");
  assert.equal(sci("sin(90)"), "1");
  assert.equal(sci("cos(180)"), "-1");
  assert.equal(sci("sin(60)"), "0.866025403784"); // sqrt(3)/2 = 0.86602540378443864676...
  assert.equal(sci("tan(60)"), "1.73205080757"); // sqrt(3) = 1.7320508075688772...
});

test("the same angles in radians", () => {
  assert.equal(sci("sin(pi/2)", "rad"), "1");
  assert.equal(sci("cos(pi/3)", "rad"), "0.5");
  assert.equal(sci("tan(pi/4)", "rad"), "1");
  assert.equal(sci("sin(30)", "rad"), "-0.988031624093"); // sin of 30 radians = -0.98803162409286...
  assert.equal(sci("sin(pi)", "rad"), "0");
});

test("inverse trigonometry uses the selected unit", () => {
  assert.equal(sci("atan(3/4)"), "36.8698976458"); // 3-4-5 triangle angle: 36.86989764584402 degrees
  assert.equal(sci("asin(0.5)"), "30");
  assert.equal(sci("acos(0.5)"), "60");
  assert.equal(sci("atan(1)", "rad"), "0.785398163397"); // pi/4
});

test("logarithms, exponentials and roots", () => {
  assert.equal(sci("log(100)"), "2");
  assert.equal(sci("log(1000000)"), "6");
  assert.equal(sci("ln(e^3)"), "3");
  assert.equal(sci("ln(10)"), "2.30258509299"); // 2.302585092994046
  assert.equal(sci("sqrt(2)"), "1.41421356237");
  assert.equal(sci("cbrt(125)"), "5");
  assert.equal(sci("2^10"), "1024");
  assert.equal(sci("1000*1.05^10"), "1628.89462678"); // 1.05^10 = 1.628894626777442
  assert.equal(sci("e^(ln(5))"), "5");
});

test("factorials, permutations and combinations", () => {
  assert.equal(sci("6!"), "720");
  assert.equal(sci("nCr(52,5)"), "2598960"); // five-card poker hands
  assert.equal(sci("nPr(10,3)"), "720"); // 10 * 9 * 8
  assert.equal(sci("nCr(6,3)"), "20");
});

test("brackets, implicit multiplication and constants", () => {
  assert.equal(sci("2(3+4)"), "14");
  assert.equal(sci("2pi*5"), "31.4159265359"); // circumference of a circle with radius 5
  assert.equal(sci("pi*5^2"), "78.5398163397"); // area of the same circle: 78.53981633974483
  assert.equal(sci("(1+sqrt(5))/2"), "1.61803398875"); // golden ratio
});

test("errors are plain-language and never NaN or Infinity", () => {
  for (const bad of ["1/0", "sqrt(-4)", "ln(-1)", "asin(5)", "tan(90)", "(-1)!", "0^0", "5 +", "sin()", "2**"]) {
    const out = sci(bad);
    assert.ok(out.startsWith("ERROR:"), `${bad} -> ${out}`);
    assert.ok(!/NaN|Infinity/.test(out), out);
  }
});
