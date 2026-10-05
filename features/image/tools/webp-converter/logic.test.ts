import { test } from "node:test";
import assert from "node:assert/strict";
import { describeWebp, isWebpFile, sizeChangeText, webpInfo } from "./logic";

function riff(chunks: Uint8Array[]): Uint8Array {
  const body = chunks.reduce((n, c) => n + c.length, 0);
  const out = new Uint8Array(12 + body);
  out.set([0x52, 0x49, 0x46, 0x46], 0); // RIFF
  new DataView(out.buffer).setUint32(4, 4 + body, true);
  out.set([0x57, 0x45, 0x42, 0x50], 8); // WEBP
  let o = 12;
  for (const c of chunks) {
    out.set(c, o);
    o += c.length;
  }
  return out;
}

function chunk(id: string, data: number[]): Uint8Array {
  const pad = data.length & 1;
  const out = new Uint8Array(8 + data.length + pad);
  for (let i = 0; i < 4; i++) out[i] = id.charCodeAt(i);
  new DataView(out.buffer).setUint32(4, data.length, true);
  out.set(data, 8);
  return out;
}

test("lossy VP8 header gives the frame size", () => {
  // tag (3) + start code + width 640 + height 480 (14-bit little-endian).
  const vp8 = chunk("VP8 ", [0x30, 0x01, 0x00, 0x9d, 0x01, 0x2a, 640 & 255, 640 >> 8, 480 & 255, 480 >> 8]);
  const info = webpInfo(riff([vp8]));
  assert.deepEqual(info, { kind: "lossy", lossless: false, animated: false, alpha: false, width: 640, height: 480 });
});

test("lossless VP8L header gives size and alpha", () => {
  // 14 bits width-1, 14 bits height-1, 1 bit alpha, 3 bits version.
  const v = (100 - 1) | ((50 - 1) << 14) | (1 << 28);
  const vp8l = chunk("VP8L", [0x2f, v & 255, (v >>> 8) & 255, (v >>> 16) & 255, (v >>> 24) & 255]);
  assert.deepEqual(webpInfo(riff([vp8l])), { kind: "lossless", lossless: true, animated: false, alpha: true, width: 100, height: 50 });
});

test("extended VP8X header reads flags, canvas size and finds lossless data", () => {
  const w = 1920 - 1;
  const h = 1080 - 1;
  const vp8x = chunk("VP8X", [0x10 | 0x02, 0, 0, 0, w & 255, (w >> 8) & 255, w >> 16, h & 255, (h >> 8) & 255, h >> 16]);
  const iccp = chunk("ICCP", [1, 2, 3]);
  const vp8l = chunk("VP8L", [0x2f, 0, 0, 0, 0]);
  const info = webpInfo(riff([vp8x, iccp, vp8l]));
  assert.ok(info);
  assert.equal(info.kind, "extended");
  assert.equal(info.animated, true);
  assert.equal(info.alpha, true);
  assert.equal(info.lossless, true);
  assert.equal(info.width, 1920);
  assert.equal(info.height, 1080);
  assert.equal(describeWebp(info), "WebP, lossless, transparent, animated (first frame converts) · 1920 × 1080");
});

test("non-WebP data is rejected", () => {
  assert.equal(webpInfo(new Uint8Array(40)), null);
  assert.equal(isWebpFile("", "photo.WEBP"), true);
  assert.equal(isWebpFile("image/png", "a.png"), false);
});

test("size change wording", () => {
  assert.equal(sizeChangeText(1000, 380), "62% smaller");
  assert.equal(sizeChangeText(1000, 1200), "20% larger");
  assert.equal(sizeChangeText(1000, 2400), "2.4× larger");
  assert.equal(sizeChangeText(1000, 1003), "same size");
});
