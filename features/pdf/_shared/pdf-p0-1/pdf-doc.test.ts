import { test } from "node:test";
import assert from "node:assert/strict";
import { PDFDocument } from "pdf-lib";
import {
  copyPagesToNewDoc,
  cropPageToVisualRect,
  deletePagesInPlace,
  loadEditablePdf,
  outputName,
  PdfLoadError,
  removeUnusedObjects,
  reorderPagesInPlace,
  savePdf,
  visualPageSize,
} from "./pdf-doc";
import { makeSamplePdf, readWithPdfjs } from "./test-helpers";

const SIZES: [number, number][] = [
  [300, 400],
  [310, 410],
  [320, 420],
  [330, 430],
];

test("rejects files that are not PDFs", async () => {
  await assert.rejects(loadEditablePdf(new TextEncoder().encode("hello")), (e: unknown) => e instanceof PdfLoadError && e.code === "invalid");
});

test("rejects encrypted PDFs with a pointer to Unlock PDF", async () => {
  const { PDFDocument: Cantoo } = await import("@cantoo/pdf-lib");
  const doc = await Cantoo.create();
  doc.addPage([200, 200]);
  doc.encrypt({ userPassword: "", ownerPassword: "owner" });
  const bytes = await doc.save();
  await assert.rejects(loadEditablePdf(bytes), (e: unknown) => e instanceof PdfLoadError && e.code === "encrypted" && /Unlock PDF/.test(e.message));
});

test("reorders pages in place", async () => {
  const doc = await loadEditablePdf(await makeSamplePdf({ sizes: SIZES }));
  await reorderPagesInPlace(doc, [2, 0, 3, 1]);
  const out = await readWithPdfjs(await savePdf(doc));
  assert.deepEqual(out.texts, ["Page 3", "Page 1", "Page 4", "Page 2"]);
  assert.deepEqual(out.sizes[0], [320, 420]);
  await assert.rejects(reorderPagesInPlace(await loadEditablePdf(await makeSamplePdf({ sizes: SIZES })), [0, 0, 1, 2]));
});

test("reorder keeps attributes inherited from the page tree", async () => {
  const src = await PDFDocument.create();
  src.addPage([200, 300]);
  src.addPage([200, 300]);
  // Move the MediaBox of both pages up to the root Pages node.
  const { PDFName } = await import("pdf-lib");
  const root = src.catalog.Pages();
  root.set(PDFName.of("MediaBox"), src.context.obj([0, 0, 500, 700]));
  for (const p of src.getPages()) p.node.delete(PDFName.of("MediaBox"));
  const doc = await loadEditablePdf(await src.save());
  await reorderPagesInPlace(doc, [1, 0]);
  const out = await readWithPdfjs(await savePdf(doc));
  assert.deepEqual(out.sizes, [
    [500, 700],
    [500, 700],
  ]);
});

test("deletes pages and drops their objects", async () => {
  const bytes = await makeSamplePdf({ sizes: SIZES });
  const doc = await loadEditablePdf(bytes);
  deletePagesInPlace(doc, [0, 2]);
  const removed = await removeUnusedObjects(doc);
  assert.ok(removed >= 2, `removed ${removed}`);
  const out = await readWithPdfjs(await savePdf(doc));
  assert.deepEqual(out.texts, ["Page 2", "Page 4"]);
  assert.throws(() => deletePagesInPlace(doc, [0, 1]), /every page/);
});

test("copies selected pages into a new document with its title", async () => {
  const src = await loadEditablePdf(await makeSamplePdf({ sizes: SIZES, title: "Quarterly report" }));
  const out = await copyPagesToNewDoc(src, [3, 1, 1]);
  const r = await readWithPdfjs(await savePdf(out));
  assert.deepEqual(r.texts, ["Page 4", "Page 2", "Page 2"]);
  assert.equal(r.info.Title, "Quarterly report");
});

test("crops a rotated page to the visual rectangle", async () => {
  const doc = await loadEditablePdf(await makeSamplePdf({ sizes: [[600, 800]], rotations: [90] }));
  const page = doc.getPage(0);
  assert.deepEqual(visualPageSize(page), { width: 800, height: 600 });
  // Keep the visual left half (400 × 600 of 800 × 600).
  const box = cropPageToVisualRect(page, { x: 0, y: 0, width: 400, height: 600 }, { mediaBox: true });
  assert.deepEqual(box, { x: 0, y: 0, width: 600, height: 400 });
  const r = await readWithPdfjs(await savePdf(doc));
  assert.deepEqual(r.sizes[0], [400, 600]);
});

test("output names keep the original base name", () => {
  assert.equal(outputName("Annual Report.pdf", "-rotated"), "Annual Report-rotated.pdf");
  assert.equal(outputName("", "-x"), "document-x.pdf");
});
