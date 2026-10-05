import { test } from "node:test";
import assert from "node:assert/strict";
import { ICO_SETS, buildIco, encodeBmp, parseHex, squareRect, targetKeepsAlpha } from "./logic";

// 2×2 image: red, green / blue, half-transparent white.
const px = new Uint8Array([255, 0, 0, 255, 0, 255, 0, 255, 0, 0, 255, 255, 255, 255, 255, 128]);

test("24-bit BMP: header, padding, bottom-up BGR rows", () => {
  const bmp = encodeBmp(px, 2, 2, false, [0, 0, 0]);
  const dv = new DataView(bmp.buffer);
  assert.equal(String.fromCharCode(bmp[0], bmp[1]), "BM");
  // Rows are 2 px × 3 bytes = 6, padded to 8.
  assert.equal(bmp.length, 54 + 16);
  assert.equal(dv.getUint32(2, true), 70);
  assert.equal(dv.getUint32(10, true), 54);
  assert.equal(dv.getUint32(14, true), 40);
  assert.equal(dv.getInt32(18, true), 2);
  assert.equal(dv.getInt32(22, true), 2);
  assert.equal(dv.getUint16(28, true), 24);
  assert.equal(dv.getUint32(30, true), 0);
  // First stored row is the bottom row: blue, then white at 50% over black (128).
  assert.deepEqual([...bmp.slice(54, 62)], [255, 0, 0, 128, 128, 128, 0, 0]);
  // Then the top row: red, green.
  assert.deepEqual([...bmp.slice(62, 68)], [0, 0, 255, 0, 255, 0]);
});

test("32-bit BMP keeps alpha with channel masks", () => {
  const bmp = encodeBmp(px, 2, 2, true);
  const dv = new DataView(bmp.buffer);
  assert.equal(dv.getUint32(14, true), 108);
  assert.equal(dv.getUint16(28, true), 32);
  assert.equal(dv.getUint32(30, true), 3);
  assert.equal(dv.getUint32(66, true), 0xff000000);
  assert.equal(bmp.length, 14 + 108 + 16);
  // Bottom-right pixel (white, alpha 128) is the 2nd pixel of the first stored row.
  assert.deepEqual([...bmp.slice(122 + 4, 122 + 8)], [255, 255, 255, 128]);
});

test("ICO directory points at each PNG", () => {
  const a = new Uint8Array([1, 2, 3]);
  const b = new Uint8Array([4, 5]);
  const ico = buildIco([
    { size: 256, png: a },
    { size: 16, png: b },
  ]);
  const dv = new DataView(ico.buffer);
  assert.equal(dv.getUint16(2, true), 1);
  assert.equal(dv.getUint16(4, true), 2);
  // Sorted small to large: 16 first.
  assert.equal(ico[6], 16);
  assert.equal(dv.getUint32(6 + 8, true), 2);
  assert.equal(dv.getUint32(6 + 12, true), 38);
  // 256 is stored as 0.
  assert.equal(ico[22], 0);
  assert.equal(dv.getUint32(22 + 12, true), 40);
  assert.deepEqual([...ico.slice(38)], [4, 5, 1, 2, 3]);
  assert.throws(() => buildIco([]));
  assert.throws(() => buildIco([{ size: 512, png: a }]));
  assert.deepEqual(ICO_SETS.favicon, [16, 32, 48]);
});

test("square placement for icons", () => {
  assert.deepEqual(squareRect(200, 100, 32, "fit"), { x: 0, y: 8, width: 32, height: 16 });
  assert.deepEqual(squareRect(200, 100, 32, "fill"), { x: -16, y: 0, width: 64, height: 32 });
});

test("colors and transparency support", () => {
  assert.deepEqual(parseHex("#FF8800"), [255, 136, 0]);
  assert.deepEqual(parseHex("bad"), [255, 255, 255]);
  assert.equal(targetKeepsAlpha("jpeg", false), false);
  assert.equal(targetKeepsAlpha("bmp", false), false);
  assert.equal(targetKeepsAlpha("bmp", true), true);
  assert.equal(targetKeepsAlpha("ico", false), true);
});
