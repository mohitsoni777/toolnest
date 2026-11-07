import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { PDFDict, PDFDocument, PDFHexString, PDFName, StandardFonts } from "pdf-lib";
import { embedFontChoice } from "@/features/pdf/_shared/pdf-p0-1/fonts";
import { readOverview, readStructure } from "./analyze";
import { classifyFont, infoValue, parsePdfDate, reportToText, summarizePageSizes } from "./logic";

test("parses PDF dates with time zones", () => {
  assert.deepEqual(parsePdfDate("D:20230115103000+05'30'"), { iso: "2023-01-15T10:30:00+05:30", display: "Jan 15, 2023, 10:30:00 (UTC+05:30)" });
  assert.deepEqual(parsePdfDate("D:20231201120000Z"), { iso: "2023-12-01T12:00:00Z", display: "Dec 1, 2023, 12:00:00 (UTC)" });
  assert.equal(parsePdfDate("D:2023")?.iso, "2023-01-01T00:00:00");
  assert.equal(parsePdfDate("not a date"), null);
  assert.equal(parsePdfDate("D:20231399"), null);
});

test("groups page sizes", () => {
  const g = summarizePageSizes([
    { width: 595.28, height: 841.89 },
    { width: 841.89, height: 595.28 },
    { width: 595.28, height: 841.89 },
  ]);
  assert.deepEqual(g[0], { label: "A4 portrait · 210 × 297 mm", count: 2, pages: [1, 3] });
  assert.equal(g[1].label, "A4 landscape · 297 × 210 mm");
});

test("classifies fonts", () => {
  assert.deepEqual(classifyFont("ABCDEF+Calibri-Bold", "TrueType", true), { name: "Calibri-Bold", type: "TrueType", embedded: "subset" });
  assert.deepEqual(classifyFont("Helvetica", "Type1", false), { name: "Helvetica", type: "Type 1", embedded: "standard" });
  assert.equal(classifyFont("Arial", "TrueType", false).embedded, "no");
  assert.equal(infoValue("Trapped", { name: "False" }), "False");
  assert.match(reportToText("a.pdf", [{ title: "Info", rows: [{ label: "Title", value: "" }] }]), /Title: —/);
});

test("reads document info, custom fields, fonts and page sizes", async () => {
  const doc = await PDFDocument.create();
  const page = doc.addPage([595.28, 841.89]);
  page.drawText("Hello", { font: await doc.embedFont(StandardFonts.Helvetica), size: 12, x: 50, y: 700 });
  const ttf = new Uint8Array(await readFile(join(process.cwd(), "node_modules/pdfjs-dist/standard_fonts/LiberationSans-Regular.ttf")));
  const custom = await embedFontChoice(doc, "custom", ttf);
  doc.addPage([612, 792]).drawText("Привет", { font: custom, size: 12, x: 50, y: 700 });
  doc.setTitle("Annual report");
  doc.setAuthor("Jane Doe");
  doc.setKeywords(["finance", "2026"]);
  doc.setLanguage("en-GB");
  const infoDict = doc.context.lookup(doc.context.trailerInfo.Info);
  assert.ok(infoDict instanceof PDFDict);
  infoDict.set(PDFName.of("Company"), PDFHexString.fromText("Acme Ltd"));
  const bytes = await doc.save();

  const structure = await readStructure(bytes);
  assert.equal(structure.images, 0);
  assert.equal(structure.permissions, null);
  assert.equal(structure.fonts.length, 2);
  assert.deepEqual(structure.fonts[0], { name: "Helvetica", type: "Type 1", embedded: "standard" });
  // pdf-lib names its subsets "LiberationSans-1234" (no ABCDEF+ tag), so they read as fully embedded.
  assert.match(structure.fonts[1].name, /^LiberationSans/);
  assert.equal(structure.fonts[1].type, "Composite (Type 0)");
  assert.equal(structure.fonts[1].embedded, "yes");

  const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
  const pdf = await pdfjs.getDocument({ data: bytes.slice(), verbosity: 0 }).promise;
  const o = await readOverview(pdf);
  await pdf.loadingTask.destroy();
  const get = (label: string) => o.info.find((r) => r.label === label)?.value;
  assert.equal(get("Title"), "Annual report");
  assert.equal(get("Author"), "Jane Doe");
  assert.equal(get("Keywords"), "finance 2026");
  assert.match(get("Created") ?? "", /^\w{3} \d{1,2}, \d{4}/);
  assert.deepEqual(o.custom, [{ label: "Company", value: "Acme Ltd" }]);
  assert.equal(o.language, "en-GB");
  assert.equal(o.pageSizes.length, 2);
  assert.equal(o.forms, "None");
});
