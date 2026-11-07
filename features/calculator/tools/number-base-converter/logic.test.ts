import { test } from "node:test";
import assert from "node:assert/strict";
import { asciiCharacter, baseOf, convertAll, present, signedRows, type Settings } from "./logic";
import { parseNumber } from "@/features/calculator/_shared/calculator-p0-1/bases";

const plain: Settings = { upper: true, group: false, prefix: false, maxFractionDigits: 32 };

function all(text: string, source: "bin" | "oct" | "dec" | "hex" | "custom", customBase = 36, settings: Settings = plain) {
  const r = convertAll(text, source, customBase, settings);
  if (!r.ok) throw new Error(r.error);
  return r.value;
}

test("typing decimal fills in every other field", () => {
  const c = all("255", "dec");
  assert.equal(c.outputs.bin.display, "11111111");
  assert.equal(c.outputs.oct.display, "377");
  assert.equal(c.outputs.dec.display, "255");
  assert.equal(c.outputs.hex.display, "FF");
  assert.equal(c.outputs.custom.display, "73"); // 255 = 7 * 36 + 3
  assert.equal(c.bits, 8);
});

test("typing hexadecimal, binary or octal works the same way", () => {
  assert.equal(all("1F4", "hex").outputs.dec.display, "500"); // 1*256 + 15*16 + 4 = 500
  assert.equal(all("101010", "bin").outputs.dec.display, "42");
  assert.equal(all("52", "oct").outputs.dec.display, "42"); // 5*8 + 2
  assert.equal(all("42", "dec").outputs.hex.display, "2A");
  assert.equal(all("1295", "dec", 36).outputs.custom.display, "ZZ");
  assert.equal(all("zz", "custom", 36).outputs.dec.display, "1295");
});

test("the field being typed in keeps exactly what was typed", () => {
  assert.equal(all("0xff", "hex").outputs.hex.display, "0xff");
  assert.equal(all("ff", "hex").outputs.hex.copy, "FF"); // but the copied text is normalized
});

test("display settings: grouping, prefixes and letter case", () => {
  const settings: Settings = { upper: false, group: true, prefix: true, maxFractionDigits: 32 };
  const c = all("3735928559", "dec", 36, settings);
  assert.equal(c.outputs.hex.display, "0xdead beef");
  assert.equal(c.outputs.hex.copy, "0xdeadbeef");
  assert.equal(c.outputs.bin.display, "0b1101 1110 1010 1101 1011 1110 1110 1111");
  assert.equal(c.outputs.dec.display, "3735928559"); // the source field is shown as typed
  // 0xDEADBEEF = 3,735,928,559: decimal output is grouped with commas
  assert.equal(all("DEADBEEF", "hex", 36, { ...plain, group: true }).outputs.dec.display, "3,735,928,559");
  assert.equal(present("-ff", 16, { group: false, prefix: true }), "-0xff");
  assert.equal(present("1010", 2, { group: true, prefix: true }), "0b1010");
  assert.equal(present("377", 8, { group: false, prefix: true }), "0o377");
  assert.equal(present("255", 10, { group: false, prefix: true }), "255");
});

test("negative numbers and fractions", () => {
  const n = all("-255", "dec");
  assert.equal(n.outputs.hex.display, "-FF");
  assert.equal(n.outputs.bin.display, "-11111111");
  const f = all("10.5", "dec");
  assert.equal(f.outputs.bin.display, "1010.1");
  assert.equal(f.outputs.hex.display, "A.8");
  assert.equal(f.hasFraction, true);
  assert.equal(f.anyTruncated, false);
});

test("fractions that do not end are flagged", () => {
  const c = all("0.1", "dec", 36, { ...plain, maxFractionDigits: 8 });
  assert.equal(c.outputs.bin.display, "0.00011001");
  assert.equal(c.outputs.bin.truncated, true);
  assert.equal(c.anyTruncated, true);
  assert.equal(c.outputs.dec.truncated, false);
});

test("invalid input reports the first bad digit", () => {
  const r = convertAll("12", "bin", 36, plain);
  assert.equal(r.ok, false);
  if (!r.ok) assert.match(r.error, /"2" is not a valid binary digit/);
});

test("two's complement rows for 8, 16, 32 and 64 bits", () => {
  const parsed = parseNumber("-1", 10);
  assert.ok(parsed.ok);
  if (!parsed.ok) return;
  const rows = signedRows(parsed.value, true);
  assert.deepEqual(rows.map((r) => r.bits), [8, 16, 32, 64]);
  assert.equal(rows[0].binary, "1111 1111");
  assert.equal(rows[0].hex, "FF");
  assert.equal(rows[1].hex, "FFFF");
  assert.equal(rows[2].hex, "FFFF FFFF");
  assert.equal(rows[3].hex, "FFFF FFFF FFFF FFFF");
  assert.equal(rows[0].note, "signed (two's complement)");

  const big = parseNumber("300", 10);
  assert.ok(big.ok);
  if (!big.ok) return;
  const r2 = signedRows(big.value, false);
  assert.equal(r2[0].note, "Doesn't fit");
  assert.equal(r2[1].hex, "012c"); // 300 = 0x012C in 16 bits
  assert.equal(r2[1].note, "signed or unsigned");

  const u = parseNumber("200", 10);
  assert.ok(u.ok);
  if (!u.ok) return;
  assert.equal(signedRows(u.value, true)[0].note, "unsigned only");
  assert.equal(signedRows(u.value, true)[0].hex, "C8");

  const frac = parseNumber("1.5", 10);
  assert.ok(frac.ok);
  if (frac.ok) assert.deepEqual(signedRows(frac.value, true), []);
});

test("ASCII characters", () => {
  const a = parseNumber("65", 10);
  assert.ok(a.ok);
  if (a.ok) assert.equal(asciiCharacter(a.value), "A");
  const space = parseNumber("32", 10);
  if (space.ok) assert.equal(asciiCharacter(space.value), " ");
  const ctl = parseNumber("10", 10);
  if (ctl.ok) assert.equal(asciiCharacter(ctl.value), null);
  const big = parseNumber("200", 10);
  if (big.ok) assert.equal(asciiCharacter(big.value), null);
});

test("fixed bases", () => {
  assert.equal(baseOf("bin", 7), 2);
  assert.equal(baseOf("oct", 7), 8);
  assert.equal(baseOf("dec", 7), 10);
  assert.equal(baseOf("hex", 7), 16);
  assert.equal(baseOf("custom", 7), 7);
});
