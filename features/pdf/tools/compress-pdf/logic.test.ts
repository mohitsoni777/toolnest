import { test } from "node:test";
import assert from "node:assert/strict";
import { PDFDocument, PDFName, PDFRawStream, StandardFonts } from "pdf-lib";
import { readWithPdfjs } from "@/features/pdf/_shared/pdf-p0-1/test-helpers";
import { fitWithin, planImage, renderScale, samplesToRgba, savings, unpredictPng, type ImageInfo } from "./logic";
import { losslessOptimize, recompressImages, type ImageCodec } from "./optimize";

test("undoes PNG row filters", () => {
  const data = Uint8Array.from([1, 10, 5, 2, 1, 1, 4, 0, 0, 3, 2, 2]);
  assert.deepEqual([...unpredictPng(data, 2, 1, 8)], [10, 15, 11, 16, 11, 16, 7, 13]);
  assert.throws(() => unpredictPng(Uint8Array.from([9, 1, 1]), 2, 1, 8), /filter type/);
});

test("gray samples expand to RGBA", () => {
  assert.deepEqual([...samplesToRgba(Uint8Array.from([0, 200]), 2, 1, 1)], [0, 0, 0, 255, 200, 200, 200, 255]);
});

test("sizes and limits", () => {
  assert.deepEqual(fitWithin(4000, 3000, 2000), { width: 2000, height: 1500, scaled: true });
  assert.deepEqual(fitWithin(800, 600, 2000), { width: 800, height: 600, scaled: false });
  assert.equal(renderScale(612, 792, 144).scale, 2);
  const huge = renderScale(14400, 14400, 300);
  assert.ok(huge.reduced && huge.dpi < 300);
  assert.deepEqual(savings(1000, 400), { bytes: 600, percent: 60 });
});

const base: ImageInfo = {
  width: 1000,
  height: 800,
  bpc: 8,
  filters: ["DCTDecode"],
  colorSpace: "DeviceRGB",
  predictor: 1,
  imageMask: false,
  hasMask: false,
  hasDecode: false,
  hasSMask: false,
  smaskMatte: false,
  byteLength: 200_000,
};

test("only safe images are re-encoded", () => {
  assert.deepEqual(planImage(base, 600), { action: "recompress", source: "jpeg", colors: 3, predictor: 1, resize: true });
  assert.equal(planImage({ ...base, colorSpace: "DeviceCMYK" }, 0).action, "skip");
  assert.equal(planImage({ ...base, imageMask: true }, 0).action, "skip");
  assert.equal(planImage({ ...base, filters: ["JBIG2Decode"] }, 0).action, "skip");
  assert.equal(planImage({ ...base, filters: ["FlateDecode"], bpc: 1 }, 0).action, "skip");
  // Images with a soft mask keep their size so the mask still lines up.
  const masked = planImage({ ...base, hasSMask: true }, 600);
  assert.ok(masked.action === "recompress" && !masked.resize);
});

async function sampleDoc(): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  const page = doc.addPage([400, 400]);
  page.drawText("Report body", { x: 40, y: 300, size: 18, font: await doc.embedFont(StandardFonts.Helvetica) });
  const w = 300;
  const h = 200;
  const rgb = new Uint8Array(w * h * 3);
  // Pseudo-random pixels (a photo-like image that doesn't compress well with Flate).
  let seed = 12345;
  for (let i = 0; i < rgb.length; i++) {
    seed = (seed * 1103515245 + 12345) >>> 0;
    rgb[i] = seed >>> 24;
  }
  const img = doc.context.flateStream(rgb, { Type: "XObject", Subtype: "Image", Width: w, Height: h, ColorSpace: "DeviceRGB", BitsPerComponent: 8 });
  const imgRef = doc.context.register(img);
  page.node.newXObject("Im", imgRef);
  // An uncompressed stream reachable from the catalog, and an orphan object.
  const plain = doc.context.stream(new TextEncoder().encode("BT /F1 12 Tf (repeated text) Tj ET\n".repeat(400)), {});
  doc.catalog.set(PDFName.of("ExtraData"), doc.context.register(plain));
  doc.context.register(doc.context.obj({ Orphan: true }));
  return doc.save({ useObjectStreams: false });
}

test("lossless clean-up and image re-encoding", async () => {
  const bytes = await sampleDoc();
  const doc = await PDFDocument.load(bytes);
  const calls: string[] = [];
  const fake: ImageCodec = {
    async fromJpeg() {
      calls.push("jpeg");
      return new Uint8Array(500);
    },
    async fromRgba(rgba, srcW, srcH, width, height) {
      calls.push(`rgba ${srcW}x${srcH} -> ${width}x${height} (${rgba.length})`);
      return new Uint8Array(500);
    },
  };
  const r = await recompressImages(doc, fake, { quality: 0.7, maxPx: 150 });
  assert.equal(r.images, 1);
  assert.equal(r.recompressed, 1);
  assert.deepEqual(calls, ["rgba 300x200 -> 150x100 (240000)"]);
  const img = [...doc.context.enumerateIndirectObjects()].map(([, o]) => o).find((o) => o instanceof PDFRawStream && o.dict.lookup(PDFName.of("Subtype")) === PDFName.of("Image"));
  assert.ok(img instanceof PDFRawStream);
  assert.equal(img.dict.lookup(PDFName.of("Filter")), PDFName.of("DCTDecode"));
  assert.equal(String(img.dict.lookup(PDFName.of("Width"))), "150");
  const opt = await losslessOptimize(doc);
  assert.ok(opt.removed >= 1, `removed ${opt.removed}`);
  assert.equal(opt.compressed, 1);
  const out = await doc.save({ useObjectStreams: true });
  assert.ok(out.length < bytes.length / 2, `${out.length} < ${bytes.length / 2}`);
  assert.deepEqual((await readWithPdfjs(out)).texts, ["Report body"]);
});
