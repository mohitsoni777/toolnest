import { test } from "node:test";
import assert from "node:assert/strict";
import { bitLength, groupDigits, parseNumber, signedInt, toBaseString, toBitPattern, type ParsedNumber } from "./bases";

function parse(text: string, base: number): ParsedNumber {
  const r = parseNumber(text, base);
  if (!r.ok) throw new Error(`${text} (base ${base}) should parse: ${r.error}`);
  return r.value;
}

const conv = (text: string, from: number, to: number, upper = false) => toBaseString(parse(text, from), from, to, { upper }).text;

test("integers convert between binary, octal, decimal and hexadecimal", () => {
  // 255 = 0b11111111 = 0o377 = 0xFF; 511 = 0o777 = 0x1FF (7*64 + 7*8 + 7 = 511)
  assert.equal(conv("255", 10, 2), "11111111");
  assert.equal(conv("255", 10, 8), "377");
  assert.equal(conv("255", 10, 16), "ff");
  assert.equal(conv("255", 10, 16, true), "FF");
  assert.equal(conv("777", 8, 10), "511");
  assert.equal(conv("777", 8, 16), "1ff");
  assert.equal(conv("1010", 2, 10), "10");
  assert.equal(conv("DEADBEEF", 16, 10), "3735928559");
  assert.equal(conv("0", 10, 2), "0");
});

test("prefixes, separators and signs are understood", () => {
  assert.equal(conv("0xFF", 16, 10), "255");
  assert.equal(conv("0b1010", 2, 10), "10");
  assert.equal(conv("0o17", 8, 10), "15");
  assert.equal(conv("1111 0000", 2, 10), "240");
  assert.equal(conv("1_000", 10, 16, true), "3E8");
  assert.equal(conv("1,234,567", 10, 16, true), "12D687");
  assert.equal(conv("-255", 10, 16), "-ff");
  assert.equal(conv("+255", 10, 2), "11111111");
  assert.equal(conv("−255", 10, 2), "-11111111"); // typographic minus
  assert.equal(conv("-0", 10, 2), "0");
  // "0b1" is a valid hexadecimal number (0xB1 = 177), not a binary prefix
  assert.equal(conv("0b1", 16, 10), "177");
});

test("any base from 2 to 36 works", () => {
  // zz in base 36 = 35 * 36 + 35 = 1295; z = 35
  assert.equal(conv("zz", 36, 10), "1295");
  assert.equal(conv("1295", 10, 36), "zz");
  assert.equal(conv("100", 10, 7), "202"); // 2 * 49 + 0 * 7 + 2 = 100
  assert.equal(conv("202", 7, 10), "100");
  assert.equal(conv("ZZ", 36, 2), (1295).toString(2));
});

test("integers are exact beyond 2^53", () => {
  // 2^64 = 18446744073709551616 = 0x10000000000000000
  assert.equal(conv("18446744073709551616", 10, 16), "10000000000000000");
  assert.equal(conv("10000000000000000", 16, 10), "18446744073709551616");
  assert.equal(conv("9007199254740993", 10, 2), "100000000000000000000000000000000000000000000000000001"); // 2^53 + 1 would be rounded by doubles
  const big = "9".repeat(500);
  assert.equal(conv(conv(big, 10, 36), 36, 10), big);
});

test("fractions convert exactly when they terminate", () => {
  // 0.5 = 0.1b, 0.625 = 0.101b (1/2 + 1/8), 10.5 = 1010.1b
  assert.equal(conv("0.5", 10, 2), "0.1");
  assert.equal(conv("0.625", 10, 2), "0.101");
  assert.equal(conv("10.5", 10, 2), "1010.1");
  assert.equal(conv("1010.1", 2, 10), "10.5");
  assert.equal(conv("0.1", 16, 10), "0.0625"); // 1/16
  assert.equal(conv("A.8", 16, 10), "10.5");
  assert.equal(conv(".5", 10, 2), "0.1");
  assert.equal(conv("0.75", 10, 8), "0.6"); // 6/8
});

test("fractions that never end are cut off and flagged", () => {
  // 0.1 decimal = 0.0001100110011... in binary (0.1*2 = 0.2 -> 0, 0.4 -> 0, 0.8 -> 0, 1.6 -> 1, 1.2 -> 1, 0.4 -> 0 ...)
  const r = toBaseString(parse("0.1", 10), 10, 2, { maxFractionDigits: 13 });
  assert.equal(r.text, "0.0001100110011");
  assert.equal(r.exact, false);
  // 3.14159 in hexadecimal starts 3.243F3E (0.14159*16 = 2.26544, .26544*16 = 4.24704, ...)
  const pi = toBaseString(parse("3.14159", 10), 10, 16, { upper: true, maxFractionDigits: 6 });
  assert.equal(pi.text, "3.243F3E");
  assert.equal(pi.exact, false);
});

test("invalid digits and malformed input give clear errors", () => {
  const bad = (text: string, base: number) => {
    const r = parseNumber(text, base);
    assert.equal(r.ok, false, `${text} should fail`);
    return r.ok ? "" : r.error;
  };
  assert.match(bad("102", 2), /"2" is not a valid binary digit \(binary uses only 0 and 1\)/);
  assert.match(bad("789", 8), /"8" is not a valid octal digit/);
  assert.match(bad("12a", 10), /"a" is not a valid decimal digit/);
  assert.match(bad("xyz", 16), /"x" is not a valid hexadecimal digit/);
  assert.match(bad("1.2.3", 10), /only one decimal point/);
  assert.match(bad("", 10), /Enter a number/);
  assert.match(bad(".", 10), /Enter some digits/);
  assert.match(bad("3,14", 10), /thousands separators/);
  assert.match(bad("12", 40), /2 to 36/);
  assert.match(bad("1".repeat(3001), 2), /too long/);
});

test("grouping digits for readability", () => {
  assert.equal(groupDigits("11110000", 2), "1111 0000");
  assert.equal(groupDigits("1111000", 2), "111 1000");
  assert.equal(groupDigits("DEADBEEF", 16), "DEAD BEEF");
  assert.equal(groupDigits("377", 8), "377");
  assert.equal(groupDigits("1234567", 10), "1,234,567");
  assert.equal(groupDigits("-1234567.891234", 10), "-1,234,567.891234");
  assert.equal(groupDigits("1010.101011", 2), "1010.1010 11");
  assert.equal(groupDigits("zz", 36), "zz");
});

test("bit length and two's complement patterns", () => {
  assert.equal(bitLength(BigInt(0)), 1);
  assert.equal(bitLength(BigInt(255)), 8);
  assert.equal(bitLength(BigInt(256)), 9);
  // -1 is 0xFF in 8 bits and 0xFFFF in 16 bits; -128 is 0x80; 200 only fits as unsigned
  assert.deepEqual(toBitPattern(BigInt(-1), 8), { pattern: BigInt(255), kind: "signed" });
  assert.deepEqual(toBitPattern(BigInt(-128), 8), { pattern: BigInt(128), kind: "signed" });
  assert.deepEqual(toBitPattern(BigInt(127), 8), { pattern: BigInt(127), kind: "either" });
  assert.deepEqual(toBitPattern(BigInt(200), 8), { pattern: BigInt(200), kind: "unsigned" });
  assert.equal(toBitPattern(BigInt(-129), 8), null);
  assert.equal(toBitPattern(BigInt(256), 8), null);
  assert.deepEqual(toBitPattern(BigInt(-1), 16), { pattern: BigInt(65535), kind: "signed" });
  assert.equal(signedInt(parse("-12", 10)), BigInt(-12));
});
