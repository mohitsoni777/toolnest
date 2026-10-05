import { test } from "node:test";
import assert from "node:assert/strict";
import exifr from "exifr";
import { zlibSync } from "fflate";
import { jpegComments, orientationSegment, pngTextChunks, sniffFormat, stripJpeg, stripPng, stripWebp, webpMetadata } from "./logic";

const enc = (s: string) => Array.from(s, (c) => c.charCodeAt(0));

/** JPEG segment: FF marker + 2-byte length + payload. */
function seg(marker: number, payload: number[]): number[] {
  const len = payload.length + 2;
  return [0xff, marker, len >> 8, len & 255, ...payload];
}

const SOI = [0xff, 0xd8];
const EOI = [0xff, 0xd9];
const APP0 = seg(0xe0, [...enc("JFIF\0"), 1, 1, 0, 0, 1, 0, 1, 0, 0]);
const EXIF = seg(0xe1, [...enc("Exif\0\0"), ...enc("MM\0*"), 0, 0, 0, 8, 0, 0]);
const XMP = seg(0xe1, [...enc("http://ns.adobe.com/xap/1.0/\0"), ...enc("<x:xmpmeta/>")]);
const ICC = seg(0xe2, [...enc("ICC_PROFILE\0"), 1, 1, 9, 9]);
const IPTC = seg(0xed, [...enc("Photoshop 3.0\0"), 1, 2]);
const COM = seg(0xfe, enc("Hello from a camera"));
const DQT = seg(0xdb, [0, 1, 2, 3]);
const SOF = seg(0xc0, [8, 0, 2, 0, 2, 1, 1, 0x11, 0]);
const DHT = seg(0xc4, [0, 1, 2]);
const SOS = seg(0xda, [1, 1, 0, 0, 63, 0]);
// Entropy-coded data with a stuffed FF00 and a restart marker inside.
const SCAN = [0x12, 0xff, 0x00, 0x34, 0xff, 0xd0, 0x56];

function jpeg(...segments: number[][]): Uint8Array {
  return new Uint8Array(segments.flat());
}

test("formats are recognized from their first bytes", () => {
  assert.equal(sniffFormat(jpeg(SOI, APP0, EOI)), "jpeg");
  assert.equal(sniffFormat(new Uint8Array([0x89, 0x50, 0x4e, 0x47, 13, 10, 26, 10, 0, 0, 0, 0])), "png");
  assert.equal(sniffFormat(new Uint8Array([...enc("RIFF"), 0, 0, 0, 0, ...enc("WEBP")])), "webp");
  assert.equal(sniffFormat(new Uint8Array([...enc("GIF89a"), 0, 0, 0, 0, 0, 0])), "gif");
  assert.equal(sniffFormat(new Uint8Array([0, 0, 0, 24, ...enc("ftypheic"), 0, 0, 0, 0, ...enc("mif1heic")])), "heic");
  assert.equal(sniffFormat(new Uint8Array([0, 0, 0, 28, ...enc("ftypavif"), 0, 0, 0, 0, ...enc("avifmif1miaf")])), "avif");
  assert.equal(sniffFormat(new Uint8Array([...enc("II*\0"), 8, 0, 0, 0, 0, 0, 0, 0])), "tiff");
  assert.equal(sniffFormat(new Uint8Array(12)), "unknown");
});

test("JPEG stripping removes metadata segments and keeps the image data", () => {
  const src = jpeg(SOI, APP0, EXIF, XMP, ICC, IPTC, COM, DQT, SOF, DHT, SOS, SCAN, EOI, [1, 2, 3, 4]);
  const r = stripJpeg(src, { keepIcc: true });
  assert.deepEqual([...r.bytes], [...SOI, ...APP0, ...ICC, ...DQT, ...SOF, ...DHT, ...SOS, ...SCAN, ...EOI]);
  assert.deepEqual(
    r.removed.map((x) => x.label.split(" ")[0]),
    ["EXIF", "XMP", "Photoshop", "Comment", "Data"],
  );
  assert.equal(r.removed[0].bytes, EXIF.length);
  assert.equal(r.removed[4].bytes, 4, "trailing bytes after the end of image");
  assert.ok(r.kept.includes("ICC color profile"));

  const noIcc = stripJpeg(src, { keepIcc: false });
  assert.ok(noIcc.removed.some((x) => x.label === "ICC color profile"));
  assert.equal(noIcc.bytes.length, r.bytes.length - ICC.length);
});

test("progressive JPEGs with several scans keep every scan", () => {
  const src = jpeg(SOI, DQT, SOF, DHT, SOS, SCAN, DHT, SOS, [0x99, 0xff, 0x00], EOI);
  const r = stripJpeg(src, { keepIcc: true });
  assert.deepEqual([...r.bytes], [...src]);
  assert.equal(r.removed.length, 0);
});

test("a rotated photo keeps a minimal orientation tag that exifr can read", async () => {
  const src = jpeg(SOI, APP0, EXIF, DQT, SOF, DHT, SOS, SCAN, EOI);
  const r = stripJpeg(src, { keepIcc: true, orientation: 6 });
  // Inserted right after the JFIF header.
  const seg = orientationSegment(6);
  assert.deepEqual([...r.bytes.subarray(2 + APP0.length, 2 + APP0.length + seg.length)], [...seg]);
  assert.equal(await exifr.orientation(r.bytes), 6);
  // Orientation 1 needs nothing.
  assert.equal(stripJpeg(src, { keepIcc: true, orientation: 1 }).bytes.length, r.bytes.length - seg.length);
});

test("damaged JPEGs are reported", () => {
  assert.throws(() => stripJpeg(new Uint8Array([1, 2, 3]), { keepIcc: true }), /JPEG/);
  assert.throws(() => stripJpeg(jpeg(SOI, [0xff, 0xe1, 0x40, 0x00, 1]), { keepIcc: true }), /damaged/);
  assert.throws(() => stripJpeg(jpeg(SOI, DQT, SOS, SCAN), { keepIcc: true }), /incomplete/);
});

test("JPEG comments", () => {
  assert.deepEqual(jpegComments(jpeg(SOI, APP0, COM, DQT, SOS, SCAN, EOI)), ["Hello from a camera"]);
});

/** PNG chunk with a dummy CRC (the parser doesn't check CRCs). */
function chunk(type: string, data: number[]): number[] {
  const n = data.length;
  return [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255, ...enc(type), ...data, 0, 0, 0, 0];
}
const SIG = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
const IHDR = chunk("IHDR", [0, 0, 0, 1, 0, 0, 0, 1, 8, 6, 0, 0, 0]);
const IDAT = chunk("IDAT", [1, 2, 3]);
const IEND = chunk("IEND", []);

test("PNG text chunks are read, including compressed ones", () => {
  const z = Array.from(zlibSync(new TextEncoder().encode("compressed comment")));
  const itxt = [...enc("Description\0"), 0, 0, ...enc("en\0"), ...enc("\0"), ...Array.from(new TextEncoder().encode("Café ☕"))];
  const png = new Uint8Array([
    ...SIG,
    ...IHDR,
    ...chunk("tEXt", [...enc("parameters\0"), ...enc("a castle, 30 steps")]),
    ...chunk("zTXt", [...enc("Comment\0"), 0, ...z]),
    ...chunk("iTXt", itxt),
    ...IDAT,
    ...IEND,
  ]);
  assert.deepEqual(pngTextChunks(png), [
    { keyword: "parameters", text: "a castle, 30 steps" },
    { keyword: "Comment", text: "compressed comment" },
    { keyword: "Description", text: "Café ☕" },
  ]);
});

test("PNG stripping keeps image and color chunks only", () => {
  const png = new Uint8Array([
    ...SIG,
    ...IHDR,
    ...chunk("iCCP", [...enc("sRGB\0"), 0, 1, 2]),
    ...chunk("tEXt", [...enc("Software\0"), ...enc("Editor 1.0")]),
    ...chunk("eXIf", [...enc("MM\0*"), 0, 0, 0, 8]),
    ...chunk("tIME", [7, 230, 1, 2, 3, 4, 5]),
    ...chunk("prVt", [9, 9]),
    ...IDAT,
    ...IEND,
    7,
    7,
  ]);
  const r = stripPng(png);
  assert.deepEqual([...r.bytes], [...SIG, ...IHDR, ...chunk("iCCP", [...enc("sRGB\0"), 0, 1, 2]), ...IDAT, ...IEND]);
  assert.deepEqual(
    r.removed.map((x) => x.label),
    ["Text: Software", "EXIF", "Last-modified time", "prVt chunk", "Data after the end of the image"],
  );
  assert.ok(r.kept.includes("Color profile"));
});

/** WebP chunk: fourcc + LE size + data (+ pad byte for odd sizes). */
function wchunk(id: string, data: number[]): number[] {
  const n = data.length;
  return [...enc(id), n & 255, (n >> 8) & 255, (n >> 16) & 255, (n >>> 24) & 255, ...data, ...(n & 1 ? [0] : [])];
}

test("WebP stripping drops EXIF and XMP and clears their flags", () => {
  const vp8x = wchunk("VP8X", [0x20 | 0x10 | 0x08 | 0x04, 0, 0, 0, 0, 0, 0, 0, 0, 0]);
  const body = [...vp8x, ...wchunk("ICCP", [1, 2]), ...wchunk("VP8L", [0x2f, 0, 0, 0, 0]), ...wchunk("EXIF", [1, 2, 3]), ...wchunk("XMP ", [4, 5, 6, 7])];
  const len = 4 + body.length;
  const webp = new Uint8Array([...enc("RIFF"), len & 255, (len >> 8) & 255, 0, 0, ...enc("WEBP"), ...body]);
  const r = stripWebp(webp);
  const dv = new DataView(r.bytes.buffer);
  assert.equal(dv.getUint32(4, true), r.bytes.length - 8);
  assert.equal(r.bytes[20], 0x20 | 0x10, "ICC and alpha flags stay, EXIF and XMP flags are cleared");
  assert.deepEqual(
    r.removed.map((x) => x.label.split(" ")[0]),
    ["EXIF", "XMP"],
  );
  assert.equal(r.bytes.length, 12 + vp8x.length + wchunk("ICCP", [1, 2]).length + wchunk("VP8L", [0x2f, 0, 0, 0, 0]).length);
  assert.ok(r.kept.includes("ICC color profile"));
  assert.equal(webp[20], 0x3c, "the input is not modified");
});

test("WebP EXIF and XMP chunks are extracted for reading", () => {
  const body = [...wchunk("VP8X", [0x0c, 0, 0, 0, 0, 0, 0, 0, 0, 0]), ...wchunk("EXIF", [...enc("Exif\0\0"), ...enc("MM\0*"), 0, 0, 0, 8]), ...wchunk("XMP ", enc("<x:xmpmeta/>"))];
  const len = 4 + body.length;
  const webp = new Uint8Array([...enc("RIFF"), len & 255, (len >> 8) & 255, 0, 0, ...enc("WEBP"), ...body]);
  const m = webpMetadata(webp);
  assert.deepEqual([...(m.exif ?? [])], [...enc("MM\0*"), 0, 0, 0, 8]);
  assert.equal(m.xmp, "<x:xmpmeta/>");
  assert.deepEqual(webpMetadata(new Uint8Array(4)), { exif: null, xmp: null });
});
