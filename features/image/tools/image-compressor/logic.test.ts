import { test } from "node:test";
import assert from "node:assert/strict";
import { colorsToQuality, limitSize, percentSaved, pngSize, resolveFormat, resultNote, searchQuality, shrinkFor } from "./logic";

const all = { webp: true, avif: true };
const safari = { webp: false, avif: false };

test("longest-side limit keeps the aspect ratio and never enlarges", () => {
  assert.deepEqual(limitSize(4000, 3000, 2000), { width: 2000, height: 1500, resized: true });
  assert.deepEqual(limitSize(3000, 4000, 1000), { width: 750, height: 1000, resized: true });
  assert.deepEqual(limitSize(800, 600, 2000), { width: 800, height: 600, resized: false });
  assert.deepEqual(limitSize(800, 600, null), { width: 800, height: 600, resized: false });
});

test("auto format keeps the input format when the browser can write it", () => {
  assert.equal(resolveFormat("image/jpeg", "a.jpg", "auto", all, false).format, "jpeg");
  assert.equal(resolveFormat("image/png", "a.png", "auto", all, true).format, "png");
  assert.equal(resolveFormat("image/webp", "a.webp", "auto", all, false).format, "webp");
  assert.equal(resolveFormat("image/heic", "a.heic", "auto", all, false).format, "jpeg");
  assert.equal(resolveFormat("image/gif", "a.gif", "auto", all, false).format, "png");
  assert.equal(resolveFormat("image/bmp", "a.bmp", "auto", all, true).format, "png");
});

test("formats the browser can't write fall back with a note", () => {
  const webp = resolveFormat("image/webp", "a.webp", "auto", safari, false);
  assert.equal(webp.format, "jpeg");
  assert.match(webp.note ?? "", /WebP/);
  const avif = resolveFormat("image/avif", "a.avif", "auto", { webp: true, avif: false }, true);
  assert.equal(avif.format, "webp");
  const forced = resolveFormat("image/png", "a.png", "avif", safari, true);
  assert.equal(forced.format, "png");
  assert.match(forced.note ?? "", /AVIF isn't supported/);
  assert.equal(resolveFormat("image/png", "a.png", "jpeg", safari, true).format, "jpeg");
});

test("PNG colors map to the library's quality scale", () => {
  assert.equal(colorsToQuality(256), 0.0625);
  assert.equal(colorsToQuality(4096), 1);
  assert.equal(colorsToQuality(99999), 1);
});

test("bisection finds the highest quality under the target", async () => {
  const calls: number[] = [];
  // Fake encoder: 1000 bytes at quality 1, linear in quality.
  const enc = async (q: number) => {
    calls.push(q);
    return { size: Math.round(1000 * q), data: q };
  };
  const r = await searchQuality(enc, 500);
  assert.ok(r);
  assert.ok(r.size <= 500);
  assert.ok(r.q > 0.48 && r.q <= 0.5, `q=${r.q}`);
  assert.equal(calls.length, 8, "top, bottom and six bisection steps");
  const fits = await searchQuality(enc, 2000);
  assert.equal(fits?.q, 0.95);
  assert.equal(await searchQuality(enc, 10), null, "even the lowest quality is too big");
});

test("shrinking aims at the target from the size ratio", () => {
  assert.deepEqual(shrinkFor(400_000, 100_000, 4000, 3000), { width: 1900, height: 1425 });
  assert.deepEqual(shrinkFor(10_000_000, 1000, 4000, 3000), { width: 1200, height: 900 }, "at most 70% smaller per step");
  assert.deepEqual(shrinkFor(101, 100, 1000, 1000), { width: 900, height: 900 }, "at least 10% smaller per step");
});

test("result notes", () => {
  assert.equal(percentSaved(1000, 260), 74);
  assert.equal(resultNote({ before: "3.1 MB", pct: 74, width: 4032, height: 3024, label: "JPG 75%" }), "was 3.1 MB · 74% smaller · 4032 × 3024 · JPG 75%");
  assert.equal(resultNote({ before: "1 KB", pct: -12.4, width: 1, height: 1, label: "PNG", extra: [null, "kept"] }), "was 1 KB · 12% larger · 1 × 1 · PNG · kept");
});

test("PNG dimensions come from the IHDR chunk", () => {
  const b = new Uint8Array(24);
  b.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13, 0x49, 0x48, 0x44, 0x52]);
  new DataView(b.buffer).setUint32(16, 1920);
  new DataView(b.buffer).setUint32(20, 1080);
  assert.deepEqual(pngSize(b), { width: 1920, height: 1080 });
  assert.equal(pngSize(new Uint8Array(24)), null);
});
