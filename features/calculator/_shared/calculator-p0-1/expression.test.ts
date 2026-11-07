import { test } from "node:test";
import assert from "node:assert/strict";
import { evaluate, formatResult, FUNCTION_NAMES, roundSignificant, type EvalOptions } from "./expression";

/** Evaluate and format the way the calculator displays results. */
function calc(expr: string, options?: EvalOptions): string {
  const r = evaluate(expr, options);
  return r.ok ? formatResult(r.value) : `ERROR: ${r.error}`;
}

function errorOf(expr: string, options?: EvalOptions): string {
  const r = evaluate(expr, options);
  assert.equal(r.ok, false, `${expr} should fail`);
  return r.ok ? "" : r.error;
}

test("operator precedence follows the standard order of operations (PEMDAS)", () => {
  assert.equal(calc("1+2*3"), "7");
  assert.equal(calc("(1+2)*3"), "9");
  assert.equal(calc("10-4-3"), "3"); // left to right
  assert.equal(calc("2*3+4*5"), "26");
  assert.equal(calc("100/10/5"), "2");
  assert.equal(calc("10/4"), "2.5");
});

test("exponents are right-associative and bind tighter than unary minus", () => {
  assert.equal(calc("2^3^2"), "512"); // 2^(3^2), the usual mathematical convention
  assert.equal(calc("-2^2"), "-4");
  assert.equal(calc("(-2)^2"), "4");
  assert.equal(calc("2^-2"), "0.25");
  assert.equal(calc("2**10"), "1024");
  assert.equal(calc("2^3!"), "64"); // factorial binds tighter than ^
});

test("unicode operators are accepted", () => {
  assert.equal(calc("6×7"), "42");
  assert.equal(calc("84÷2"), "42");
  assert.equal(calc("50−8"), "42");
  assert.equal(calc("√144+√(16)"), "16");
});

test("binary floating point noise is rounded away (0.1 + 0.2 is 0.3)", () => {
  // IEEE-754 doubles give 0.30000000000000004; the calculator shows 12 significant digits.
  assert.equal(calc("0.1+0.2"), "0.3");
  assert.equal(calc("(0.1+0.2)*10"), "3");
  assert.equal(calc("2/3*3"), "2");
  assert.equal(calc("1/3"), "0.333333333333");
  assert.equal(calc("1.1*1.1"), "1.21");
});

test("percent works like a phone calculator", () => {
  assert.equal(calc("50%"), "0.5");
  assert.equal(calc("200+10%"), "220"); // 200 plus 10% of 200
  assert.equal(calc("200-10%"), "180");
  assert.equal(calc("200*10%"), "20");
  assert.equal(calc("200/50%"), "400");
  assert.equal(calc("100+10%+5%"), "115.5"); // 110, then 5% of 110
  assert.equal(calc("200+10%", { relativePercent: false }), "200.1");
});

test("standard trigonometry values in degrees", () => {
  // Unit-circle values found in any trigonometry table.
  assert.equal(calc("sin(30)"), "0.5");
  assert.equal(calc("cos(60)"), "0.5");
  assert.equal(calc("tan(45)"), "1");
  assert.equal(calc("sin(90)"), "1");
  assert.equal(calc("cos(90)"), "0");
  assert.equal(calc("sin(180)"), "0");
  assert.equal(calc("cos(180)"), "-1");
  assert.equal(calc("sin(270)"), "-1");
  assert.equal(calc("sin(-30)"), "-0.5");
  assert.equal(calc("sin(390)"), "0.5");
  assert.equal(calc("cos(45)"), "0.707106781187"); // sqrt(2)/2 = 0.70710678118654752...
});

test("standard trigonometry values in radians", () => {
  const rad: EvalOptions = { angle: "rad" };
  assert.equal(calc("sin(pi)", rad), "0");
  assert.equal(calc("cos(pi/2)", rad), "0");
  assert.equal(calc("sin(pi/6)", rad), "0.5");
  assert.equal(calc("cos(pi)", rad), "-1");
  assert.equal(calc("tan(pi/4)", rad), "1");
  assert.equal(calc("sin(1)", rad), "0.841470984808"); // 0.8414709848078965...
  assert.equal(calc("asin(1)", rad), "1.57079632679"); // pi/2
});

test("inverse trigonometry returns angles in the chosen unit", () => {
  assert.equal(calc("asin(0.5)"), "30");
  assert.equal(calc("acos(0.5)"), "60");
  assert.equal(calc("atan(1)"), "45");
  assert.equal(calc("atan2(1,1)"), "45");
  assert.equal(calc("acos(-1)", { angle: "rad" }), "3.14159265359");
  assert.equal(calc("arcsin(1)"), "90");
});

test("hyperbolic functions", () => {
  // Reference values: sinh(1) = 1.1752011936438014, cosh(1) = 1.5430806348152437, tanh(1) = 0.7615941559557649
  assert.equal(calc("sinh(1)"), "1.17520119364");
  assert.equal(calc("cosh(1)"), "1.54308063482");
  assert.equal(calc("tanh(1)"), "0.761594155956");
  assert.equal(calc("asinh(sinh(2))"), "2");
  assert.equal(calc("acosh(1)"), "0");
});

test("logarithms and powers", () => {
  assert.equal(calc("ln(e)"), "1");
  assert.equal(calc("ln(1)"), "0");
  assert.equal(calc("log(1000)"), "3");
  assert.equal(calc("log(0.01)"), "-2");
  assert.equal(calc("log(8, 2)"), "3");
  assert.equal(calc("log2(1024)"), "10");
  assert.equal(calc("e^1"), "2.71828182846");
  assert.equal(calc("exp(2)"), "7.38905609893"); // e^2 = 7.38905609893065...
  assert.equal(calc("10^3"), "1000");
  assert.equal(calc("2^0.5"), "1.41421356237"); // sqrt(2) = 1.41421356237309504880...
});

test("roots", () => {
  assert.equal(calc("sqrt(144)"), "12");
  assert.equal(calc("√2"), "1.41421356237");
  assert.equal(calc("cbrt(27)"), "3");
  assert.equal(calc("cbrt(-8)"), "-2");
  assert.equal(calc("root(32, 5)"), "2");
  assert.equal(calc("root(-8, 3)"), "-2");
  assert.equal(calc("√4^3"), "8"); // (√4)^3
});

test("factorial, permutations and combinations", () => {
  assert.equal(calc("0!"), "1");
  assert.equal(calc("5!"), "120");
  assert.equal(calc("10!"), "3628800");
  assert.equal(calc("3!!"), "720"); // (3!)! = 6!
  assert.equal(calc("-3!"), "-6");
  assert.equal(calc("20!"), "2.43290200818e+18"); // 20! = 2,432,902,008,176,640,000
  // 170! is the largest factorial a double can hold: 7.257415615307994e306
  assert.equal(calc("170!"), "7.25741561531e+306");
  assert.match(errorOf("171!"), /170/);
  assert.match(errorOf("2.5!"), /whole number/);
  assert.match(errorOf("(-1)!"), /whole number/);
  // C(52,5) = 2,598,960 is the number of 5-card poker hands; P(5,2) = 20; C(10,3) = 120
  assert.equal(calc("nCr(52,5)"), "2598960");
  assert.equal(calc("nPr(5,2)"), "20");
  assert.equal(calc("nCr(10,3)"), "120");
  assert.equal(calc("nCr(5,0)"), "1");
  assert.equal(calc("nCr(5,5)"), "1");
  assert.match(errorOf("nCr(3,5)"), /cannot be larger/);
});

test("constants", () => {
  assert.equal(calc("pi"), "3.14159265359");
  assert.equal(calc("π"), "3.14159265359");
  assert.equal(calc("e"), "2.71828182846");
  assert.equal(calc("tau"), "6.28318530718");
  assert.equal(calc("phi"), "1.61803398875"); // golden ratio 1.6180339887498949...
});

test("implicit multiplication", () => {
  assert.equal(calc("2π"), "6.28318530718");
  assert.equal(calc("3(4+5)"), "27");
  assert.equal(calc("(1+2)(3+4)"), "21");
  assert.equal(calc("2sin(30)"), "1");
  assert.equal(calc("2e"), "5.43656365692"); // 2 times e
  assert.match(errorOf("2 3"), /Unexpected number 3/); // two numbers in a row is a typo, not 6
});

test("scientific notation in numbers", () => {
  assert.equal(calc("1e3+1"), "1001");
  assert.equal(calc("2.5e-3"), "0.0025");
  assert.equal(calc("1E3"), "1000");
  assert.equal(calc("1.5e+20"), "1.5e+20");
});

test("modulo uses the sign of the divisor", () => {
  assert.equal(calc("7 mod 3"), "1");
  assert.equal(calc("-7 mod 3"), "2");
  assert.equal(calc("mod(10, 4)"), "2");
  assert.match(errorOf("5 mod 0"), /divide by zero/);
});

test("rounding functions", () => {
  assert.equal(calc("round(2.5)"), "3");
  assert.equal(calc("round(-2.5)"), "-3"); // half away from zero
  assert.equal(calc("round(2.567, 2)"), "2.57");
  assert.equal(calc("floor(-2.5)"), "-3");
  assert.equal(calc("ceil(2.1)"), "3");
  assert.equal(calc("trunc(-2.7)"), "-2");
  assert.equal(calc("abs(-5)"), "5");
  assert.equal(calc("max(1, 5, 3)"), "5");
  assert.equal(calc("min(4, 2, 8)"), "2");
});

test("missing closing brackets at the end are closed automatically", () => {
  assert.equal(calc("sin(30"), "0.5");
  assert.equal(calc("(2+3"), "5");
  assert.equal(calc("nCr(5,2"), "10");
});

test("clear error messages for bad input", () => {
  assert.match(errorOf("1/0"), /divide by zero/);
  assert.match(errorOf("0/0"), /divide by zero/);
  assert.match(errorOf("sqrt(-1)"), /not a real number/);
  assert.match(errorOf("ln(0)"), /positive/);
  assert.match(errorOf("log(-5)"), /positive/);
  assert.match(errorOf("asin(2)"), /between -1 and 1/);
  assert.match(errorOf("tan(90)"), /undefined/);
  assert.match(errorOf("tan(pi/2)", { angle: "rad" }), /undefined/);
  assert.match(errorOf("0^0"), /undefined/);
  assert.match(errorOf("(-8)^(1/3)"), /real fractional power/);
  assert.match(errorOf("9^9^9"), /too large/);
  assert.match(errorOf("12+"), /incomplete/);
  assert.match(errorOf("2+3)"), /no matching/);
  assert.match(errorOf("()"), /nothing between/);
  assert.match(errorOf(""), /Enter an expression/);
  assert.match(errorOf("foo(3)"), /Unknown name "foo"/);
  assert.match(errorOf("sin"), /needs its value in brackets/);
  assert.match(errorOf("sin30"), /write sin/);
  assert.match(errorOf("3 $ 4"), /Unexpected character/);
  assert.match(errorOf("sin(1,2)"), /takes 1 value/);
  assert.match(errorOf("1,234 + 5"), /thousands separators/);
  assert.match(errorOf("(1,2)"), /only separates the values of a function/);
});

test("names that exist on every JavaScript object are not functions", () => {
  assert.match(errorOf("constructor(1)"), /Unknown name/);
  assert.match(errorOf("toString"), /Unknown name/);
  assert.match(errorOf("__proto__"), /Unknown name/);
});

test("there is no way to run code through the input", () => {
  assert.match(errorOf("process.exit(1)"), /Unexpected|Unknown/);
  assert.match(errorOf("alert(1)"), /Unknown name/);
  assert.match(errorOf("(()=>1)()"), /Unexpected|nothing between/);
  assert.match(errorOf("`1+1`"), /Unexpected character/);
});

test("very long or deeply nested input fails safely instead of hanging", () => {
  assert.match(errorOf("1+".repeat(600) + "1"), /too long/);
  const deep = "(".repeat(450) + "1" + ")".repeat(450);
  assert.equal(calc(deep), "1");
});

test("roundSignificant keeps safe integers exact", () => {
  assert.equal(roundSignificant(123456789012345), 123456789012345);
  assert.equal(roundSignificant(0.1 + 0.2), 0.3);
  assert.equal(roundSignificant(-0), 0);
});

test("formatResult layout", () => {
  assert.equal(formatResult(0), "0");
  assert.equal(formatResult(-0), "0");
  assert.equal(formatResult(1234567.891, { group: true }), "1,234,567.891");
  assert.equal(formatResult(-1234567, { group: true }), "-1,234,567");
  assert.equal(formatResult(123456789012345), "123456789012345");
  assert.equal(formatResult(1e15), "1e+15");
  assert.equal(formatResult(1.5e20), "1.5e+20");
  assert.equal(formatResult(-2.5e-12), "-2.5e-12");
  assert.equal(formatResult(0.0000001), "0.0000001");
  assert.equal(formatResult(0.000001234), "0.000001234");
  assert.equal(formatResult(123456789012345.6), "1.23456789012e+14"); // would otherwise print rounded zeros that look exact
  assert.equal(formatResult(Math.PI, { digits: 6 }), "3.14159");
});

test("every function name used by the keypad exists", () => {
  for (const name of ["sin", "cos", "tan", "asin", "acos", "atan", "sinh", "cosh", "tanh", "asinh", "acosh", "atanh", "log", "ln", "sqrt", "cbrt", "abs", "exp", "ncr", "npr", "root", "fact"]) {
    assert.ok(FUNCTION_NAMES.includes(name), name);
  }
});
