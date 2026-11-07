import { test } from "node:test";
import assert from "node:assert/strict";
import { calculateBinary, otherBases, type BinOp } from "./logic";

function run(op: BinOp, a: string, b = "", width = 0, shift = 0) {
  return calculateBinary({ a, b, op, width, shift });
}

test("AND, OR and XOR on 1011 (11) and 0110 (6)", () => {
  // 11 & 6 = 2, 11 | 6 = 15, 11 ^ 6 = 13 (worked out bit by bit)
  assert.equal(run("and", "1011", "0110").binary, "0010");
  assert.equal(run("or", "1011", "0110").binary, "1111");
  assert.equal(run("xor", "1011", "0110").binary, "1101");
  assert.equal(run("and", "1011", "0110").value, BigInt(2));
});

test("bitwise results keep leading zeros at the chosen width", () => {
  assert.equal(run("and", "1011", "0110", 8).binary, "00000010");
  assert.equal(run("or", "1", "1", 4).binary, "0001");
  assert.equal(run("and", "1", "0").binary, "0"); // auto width is at least one bit
});

test("NOT inverts every bit within the register width", () => {
  assert.equal(run("not", "1011").binary, "0100"); // 4 bits wide
  assert.equal(run("not", "1011", "", 8).binary, "11110100"); // 244
  assert.equal(run("not", "1011", "", 8).value, BigInt(244));
  assert.equal(run("not", "0", "", 4).binary, "1111");
});

test("NAND, NOR and XNOR", () => {
  // 1011 AND 0110 = 0010 -> NAND 1101; OR = 1111 -> NOR 0000; XOR = 1101 -> XNOR 0010
  assert.equal(run("nand", "1011", "0110").binary, "1101");
  assert.equal(run("nor", "1011", "0110").binary, "0000");
  assert.equal(run("xnor", "1011", "0110").binary, "0010");
});

test("addition", () => {
  assert.equal(run("add", "1011", "0110").binary, "10001"); // 11 + 6 = 17
  assert.equal(run("add", "0", "0").binary, "0");
  assert.equal(run("add", "111", "1").binary, "1000");
  assert.equal(run("add", "-101", "11").binary, "-10"); // -5 + 3 = -2
});

test("subtraction, including negative results", () => {
  assert.equal(run("sub", "1011", "0110").binary, "101"); // 11 - 6 = 5
  assert.equal(run("sub", "0110", "1011").binary, "-101"); // 6 - 11 = -5
  assert.equal(run("sub", "101", "101").binary, "0");
});

test("a fixed width shows overflow and two's complement", () => {
  const over = run("add", "11111111", "1", 8);
  assert.equal(over.binary, "100000000"); // exact: 255 + 1 = 256
  assert.equal(over.wrapped?.binary, "00000000");
  assert.equal(over.wrapped?.overflow, true);
  assert.match(over.warnings.join(" "), /overflows/);

  const neg = run("sub", "110", "1011", 8); // 6 - 11 = -5 = 11111011 in 8-bit two's complement
  assert.equal(neg.binary, "-101");
  assert.equal(neg.wrapped?.binary, "11111011");
  assert.equal(neg.wrapped?.overflow, true);
  assert.match(neg.warnings.join(" "), /two's complement/);

  const fine = run("add", "1011", "0110", 8);
  assert.equal(fine.wrapped?.binary, "00010001");
  assert.equal(fine.wrapped?.overflow, false);
});

test("multiplication and division", () => {
  assert.equal(run("mul", "1011", "0110").binary, "1000010"); // 11 * 6 = 66
  assert.equal(run("mul", "1011", "0").binary, "0");
  const d = run("div", "1011", "0110"); // 11 / 6 = 1 remainder 5
  assert.equal(d.binary, "1");
  assert.equal(d.remainder, BigInt(5));
  const e = run("div", "1101", "11"); // 13 / 3 = 4 remainder 1
  assert.equal(e.binary, "100");
  assert.equal(e.remainder, BigInt(1));
  assert.throws(() => run("div", "101", "0"), /divide by zero/);
});

test("shifts", () => {
  assert.equal(run("shl", "1011", "", 0, 2).binary, "101100"); // 11 << 2 = 44
  assert.equal(run("shr", "1011", "", 0, 1).binary, "0101"); // 11 >> 1 = 5, shown in the 4-bit register of A
  assert.equal(run("shr", "1011", "", 0, 1).value, BigInt(5));
  assert.equal(run("shr", "1011", "", 0, 10).value, BigInt(0));
  const lost = run("shl", "11110000", "", 8, 1);
  assert.equal(lost.binary, "11100000");
  assert.equal(lost.lostBits, BigInt(1));
  assert.match(lost.warnings.join(" "), /shifted out/);
  assert.match(run("not", "1011", "", 8).notes.join(" "), /an 8-bit register/);
  assert.throws(() => run("shl", "1", "", 0, -1), /0 or more/);
});

test("numbers are exact beyond 64 bits", () => {
  const a = "1".repeat(130);
  const r = run("add", a, "1");
  assert.equal(r.binary, "1" + "0".repeat(130)); // 2^130 - 1 + 1 = 2^130
  assert.equal(r.bits, 131);
  assert.match(r.working, /too long/);
  assert.equal(run("add", "1".repeat(100), "1").binary, "1" + "0".repeat(100));
});

test("input checks", () => {
  assert.throws(() => run("and", "1012", "1"), /First number: "2" is not a valid binary digit/);
  assert.throws(() => run("and", "101", "abc"), /Second number/);
  assert.throws(() => run("and", "101.1", "1"), /whole numbers/);
  assert.throws(() => run("and", "-1", "1"), /non-negative/);
  assert.throws(() => run("not", "-1"), /non-negative/);
  assert.throws(() => run("and", "100000000", "1", 8), /needs 9 bits but the width is set to 8-bit/);
  assert.equal(run("and", "0b1010", "1_1").binary, "0010"); // prefix and underscore are accepted
});

test("other bases for the result", () => {
  assert.deepEqual(otherBases(BigInt(244)), { decimal: "244", hex: "F4", octal: "364" });
  assert.deepEqual(otherBases(BigInt(-5)), { decimal: "-5", hex: "-5", octal: "-5" });
  assert.deepEqual(otherBases(BigInt(1000000)), { decimal: "1,000,000", hex: "F4240", octal: "3641100" });
});

test("the working lines up the columns", () => {
  const and = run("and", "10110110", "01101101").working.split("\n");
  assert.equal(and[0], "  1011 0110   A = 182");
  assert.equal(and[1], "& 0110 1101   B = 109");
  assert.equal(and[3], "  0010 0100   AND = 36");

  const add = run("add", "1011", "110").working;
  assert.match(add, /A = 11/);
  assert.match(add, /B = 6/);
  assert.match(add, /= 17/);
  // carries for 1011 + 0110: columns (right to left) 1+0, 1+1 carry, 0+1+1 carry, 1+0+1 carry
  const carryLine = add.split("\n")[0];
  assert.equal(carryLine.trim().startsWith("carry"), true);

  const mul = run("mul", "1011", "110").working;
  assert.match(mul, /A shifted left 1 \(bit 1 of B is 1\)/);
  assert.match(mul, /0 \(bit 0 of B is 0\)/);
  assert.match(mul, /= 66/);

  const div = run("div", "1011", "110").working;
  assert.match(div, /quotient {2}= 1 {3}\(1\)/);
  assert.match(div, /remainder = 101 {3}\(5\)/);
  assert.match(div, /check: 1 × 110 \+ 101 = 1011/);

  const not = run("nand", "1011", "110").working;
  assert.match(not, /A AND B = 2/);
  assert.match(not, /NAND = 13/);
});
