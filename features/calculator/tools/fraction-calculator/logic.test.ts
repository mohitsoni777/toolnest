import { test } from "node:test";
import assert from "node:assert/strict";
import {
  combine,
  compare,
  conversions,
  decimalExpansion,
  equivalentFractions,
  formatExpansion,
  formatFrac,
  formatMixed,
  frac,
  gcd,
  lcm,
  parseFractionText,
  readParts,
  reduce,
  roundedDecimal,
  simplifySteps,
  solve,
  toMixed,
  type Frac,
  type Op,
} from "./logic";

const B = (x: number | string) => BigInt(x);
const f = (n: number, d: number): Frac => frac(B(n), B(d));
const calc = (op: Op, a: Frac, b: Frac) => formatFrac(reduce(combine(op, a, b)));

test("greatest common divisor and least common multiple", () => {
  assert.equal(gcd(B(12), B(18)), B(6));
  assert.equal(gcd(B(-12), B(18)), B(6));
  assert.equal(gcd(B(0), B(5)), B(5));
  assert.equal(lcm(B(4), B(6)), B(12));
  assert.equal(lcm(B(3), B(7)), B(21));
});

test("addition and subtraction use a common denominator", () => {
  // Worked by hand: 1/2 + 1/3 = 3/6 + 2/6 = 5/6; 3/4 - 1/6 = 9/12 - 2/12 = 7/12
  assert.equal(calc("add", f(1, 2), f(1, 3)), "5/6");
  assert.equal(calc("sub", f(3, 4), f(1, 6)), "7/12");
  assert.equal(calc("add", f(1, 4), f(3, 4)), "1"); // reduces to a whole number
  assert.equal(calc("sub", f(1, 3), f(1, 2)), "-1/6");
  assert.equal(calc("add", f(-1, 2), f(1, 2)), "0");
});

test("multiplication and division", () => {
  // 2/3 x 3/4 = 6/12 = 1/2; (1/2) / (1/4) = (1/2) x 4 = 2; (3/5) / (9/10) = 30/45 = 2/3
  assert.equal(calc("mul", f(2, 3), f(3, 4)), "1/2");
  assert.equal(calc("div", f(1, 2), f(1, 4)), "2");
  assert.equal(calc("div", f(3, 5), f(9, 10)), "2/3");
  assert.equal(calc("mul", f(-2, 3), f(3, 4)), "-1/2");
  assert.equal(calc("div", f(1, 2), f(-1, 4)), "-2");
  assert.throws(() => combine("div", f(1, 2), f(0, 5)), /divide by zero/);
  assert.throws(() => frac(B(1), B(0)), /denominator/);
});

test("a negative denominator moves its sign to the numerator", () => {
  const x = frac(B(1), B(-2));
  assert.equal(formatFrac(x), "-1/2");
  assert.equal(formatFrac(frac(B(-1), B(-2))), "1/2");
});

test("results are exact for very large numbers", () => {
  const big = parseFractionText("123456789012345678901234567890/10");
  assert.equal(formatFrac(big), "12345678901234567890123456789");
  const a = parseFractionText("1/123456789012345678901234567891");
  const b = parseFractionText("1/123456789012345678901234567891");
  assert.equal(calc("add", a, b), "2/123456789012345678901234567891");
});

test("mixed numbers", () => {
  // 11/4 = 2 3/4 and 22/7 = 3 1/7
  assert.equal(formatMixed(f(11, 4)), "2 3/4");
  assert.equal(formatMixed(f(22, 7)), "3 1/7");
  assert.equal(formatMixed(f(-9, 4)), "-2 1/4");
  assert.equal(formatMixed(f(3, 4)), "3/4");
  assert.equal(formatMixed(f(8, 4)), "2");
  assert.deepEqual(toMixed(f(-9, 4)), { negative: true, whole: B(2), n: B(1), d: B(4) });
  // 2 3/4 + 1 1/2 = 11/4 + 3/2 = 11/4 + 6/4 = 17/4 = 4 1/4
  const a = readParts({ whole: "2", num: "3", den: "4" }, "the first fraction");
  const b = readParts({ whole: "1", num: "1", den: "2" }, "the second fraction");
  assert.equal(formatFrac(a.raw), "11/4");
  assert.equal(formatFrac(b.raw), "3/2");
  assert.match(a.note ?? "", /2 × 4 \+ 3/);
  const sum = solve("add", a.raw, b.raw, [a.note ?? ""]);
  assert.equal(formatFrac(sum.result), "17/4");
  assert.equal(formatMixed(sum.result), "4 1/4");
});

test("reading the three input boxes", () => {
  assert.equal(formatFrac(readParts({ whole: "", num: "3", den: "4" }, "x").raw), "3/4");
  assert.equal(formatFrac(readParts({ whole: "5", num: "", den: "" }, "x").raw), "5");
  assert.equal(formatFrac(readParts({ whole: "-2", num: "1", den: "4" }, "x").raw), "-9/4");
  assert.equal(formatFrac(readParts({ whole: "", num: "-3", den: "4" }, "x").raw), "-3/4");
  assert.equal(formatFrac(readParts({ whole: "", num: "6", den: "8" }, "x").raw), "6/8"); // not reduced: steps show the original
  assert.throws(() => readParts({ whole: "", num: "", den: "" }, "the first fraction"), /Enter the first fraction/);
  assert.throws(() => readParts({ whole: "", num: "3", den: "" }, "x"), /denominator/);
  assert.throws(() => readParts({ whole: "", num: "", den: "4" }, "x"), /numerator/);
  assert.throws(() => readParts({ whole: "", num: "3", den: "0" }, "x"), /can't be zero/);
  assert.throws(() => readParts({ whole: "2", num: "-1", den: "4" }, "x"), /minus sign on the whole number/);
  assert.throws(() => readParts({ whole: "", num: "1.5", den: "4" }, "x"), /whole number/);
});

test("simplifying", () => {
  assert.equal(formatFrac(reduce(f(12, 18))), "2/3");
  assert.equal(formatFrac(reduce(f(100, 8))), "25/2");
  assert.equal(formatFrac(reduce(f(0, 7))), "0");
  assert.equal(formatFrac(reduce(f(-10, 4))), "-5/2");
  assert.equal(formatFrac(reduce(f(7, 13))), "7/13");
  assert.match(simplifySteps(f(12, 18), "12/18").join(" "), /greatest common divisor of 12 and 18 is 6/);
  assert.match(simplifySteps(f(7, 13), "7/13").join(" "), /already in lowest terms/);
});

test("comparing fractions", () => {
  assert.equal(compare(f(3, 4), f(2, 3)), 1);
  assert.equal(compare(f(1, 3), f(2, 6)), 0);
  assert.equal(compare(f(-1, 2), f(1, 3)), -1);
});

test("decimal expansions end or repeat", () => {
  // Long division: 1/3 = 0.333..., 1/6 = 0.1666..., 1/7 = 0.142857142857..., 3/8 = 0.375, 1/12 = 0.08333...
  assert.equal(formatExpansion(decimalExpansion(f(1, 3))), "0.(3)");
  assert.equal(formatExpansion(decimalExpansion(f(1, 6))), "0.1(6)");
  assert.equal(formatExpansion(decimalExpansion(f(1, 7))), "0.(142857)");
  assert.equal(formatExpansion(decimalExpansion(f(3, 8))), "0.375");
  assert.equal(formatExpansion(decimalExpansion(f(1, 12))), "0.08(3)");
  assert.equal(formatExpansion(decimalExpansion(f(5, 4))), "1.25");
  assert.equal(formatExpansion(decimalExpansion(f(-7, 2))), "-3.5");
  assert.equal(formatExpansion(decimalExpansion(f(4, 1))), "4");
  assert.equal(formatExpansion(decimalExpansion(f(22, 7))), "3.(142857)");
});

test("a repeating block that is too long is cut off and marked", () => {
  // 1/9973 has a repeating block of 9972 digits
  const e = decimalExpansion(f(1, 9973), 50);
  assert.equal(e.truncated, true);
  assert.ok(formatExpansion(e).endsWith("…"));
});

test("rounded decimals round half away from zero", () => {
  assert.equal(roundedDecimal(f(1, 3), 4), "0.3333");
  assert.equal(roundedDecimal(f(2, 3), 4), "0.6667");
  assert.equal(roundedDecimal(f(1, 8), 2), "0.13"); // 0.125 rounds up
  assert.equal(roundedDecimal(f(-1, 8), 2), "-0.13");
  assert.equal(roundedDecimal(f(7, 2), 0), "4");
  assert.equal(roundedDecimal(f(1, 1000), 2), "0");
  assert.equal(roundedDecimal(f(-1, 1000), 2), "0");
  assert.equal(roundedDecimal(f(100, 1), 3), "100");
});

test("conversions to mixed number, decimal and percent", () => {
  const c = conversions(f(3, 8));
  assert.equal(c.mixed, "3/8");
  assert.equal(c.decimal, "0.375");
  assert.equal(c.percent, "37.5%");
  assert.equal(c.decimalIsInexact, false);
  const t = conversions(f(1, 3));
  assert.equal(t.decimal, "0.(3)");
  assert.equal(t.decimalRounded, "0.333333");
  assert.equal(t.percent, "≈ 33.3333%");
  assert.equal(t.percentIsInexact, true);
  assert.equal(conversions(f(7, 4)).mixed, "1 3/4");
  assert.equal(conversions(f(7, 4)).percent, "175%");
});

test("parsing typed fractions, mixed numbers and decimals", () => {
  assert.equal(formatFrac(parseFractionText("3/4")), "3/4");
  assert.equal(formatFrac(parseFractionText("12 / 18")), "2/3");
  assert.equal(formatFrac(parseFractionText("-7/3")), "-7/3");
  assert.equal(formatFrac(parseFractionText("−7/3")), "-7/3"); // typographic minus
  assert.equal(formatFrac(parseFractionText("2 3/4")), "11/4");
  assert.equal(formatFrac(parseFractionText("-2 3/4")), "-11/4");
  assert.equal(formatFrac(parseFractionText("5")), "5");
  assert.equal(formatFrac(parseFractionText("0.375")), "3/8");
  assert.equal(formatFrac(parseFractionText(".5")), "1/2");
  assert.equal(formatFrac(parseFractionText("-0.75")), "-3/4");
  assert.equal(formatFrac(parseFractionText("2.5")), "5/2");
  assert.equal(formatFrac(parseFractionText("1.5/2")), "3/4");
  assert.equal(formatFrac(parseFractionText("0.125")), "1/8");
  assert.equal(formatFrac(parseFractionText("3⁄4")), "3/4"); // fraction slash
});

test("typing mistakes give a helpful message", () => {
  assert.throws(() => parseFractionText(""), /Enter a fraction/);
  assert.throws(() => parseFractionText("abc"), /Couldn't read "abc"/);
  assert.throws(() => parseFractionText("1/0"), /denominator can't be zero/);
  assert.throws(() => parseFractionText("1/2/3"), /Couldn't read/);
  assert.throws(() => parseFractionText("2 3/0"), /denominator can't be zero/);
  assert.throws(() => parseFractionText("1/x"), /not a number/);
});

test("worked solutions explain each step", () => {
  const add = solve("add", f(1, 2), f(1, 3));
  assert.equal(formatFrac(add.result), "5/6");
  const text = add.steps.join("\n");
  assert.match(text, /least common denominator of 2 and 3 is 6/);
  assert.match(text, /3\/6 \+ 2\/6 = 5\/6/);
  assert.match(text, /already in lowest terms/);

  const mul = solve("mul", f(2, 3), f(3, 4));
  assert.match(mul.steps.join("\n"), /greatest common divisor, 6/);

  const div = solve("div", f(1, 2), f(-1, 4));
  assert.equal(formatFrac(div.result), "-2");
  assert.match(div.steps.join("\n"), /reciprocal: 1\/2 × -4/);

  const improper = solve("add", f(3, 4), f(3, 4));
  assert.equal(formatFrac(improper.result), "3/2");
  assert.match(improper.steps.join("\n"), /mixed number: 1 1\/2/);
});

test("equivalent fractions are multiples of the top and bottom", () => {
  assert.deepEqual(equivalentFractions(f(3, 4)), ["6/8", "9/12", "12/16"]);
  assert.deepEqual(equivalentFractions(f(-1, 2), 2), ["-2/4", "-3/6"]);
});
