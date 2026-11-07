import { test } from "node:test";
import assert from "node:assert/strict";
import { loadEditablePdf, savePdf } from "@/features/pdf/_shared/pdf-p0-1/pdf-doc";
import { makeSamplePdf } from "@/features/pdf/_shared/pdf-p0-1/test-helpers";
import { fitFontSize, watermarkCenters, watermarkProblem } from "./logic";
import { DEFAULT_WATERMARK, settingsProblem, stampWatermark } from "./stamp-watermark";

test("center and corner placement", () => {
  assert.deepEqual(watermarkCenters("center", 600, 800, 100, 20, 45, 10), [{ x: 300, y: 400 }]);
  // Unrotated 100×20 box in the bottom-right corner, 10 pt from the edges.
  assert.deepEqual(watermarkCenters("bottom-right", 600, 800, 100, 20, 0, 10), [{ x: 540, y: 20 }]);
  assert.deepEqual(watermarkCenters("top-left", 600, 800, 100, 20, 0, 10), [{ x: 60, y: 780 }]);
});

test("tiles cover the page", () => {
  const tiles = watermarkCenters("tile", 600, 800, 120, 30, 0, 0, 0.5);
  assert.ok(tiles.length >= 12, `got ${tiles.length}`);
  assert.ok(tiles.some((t) => t.x < 100 && t.y < 100));
  assert.ok(tiles.some((t) => t.x > 500 && t.y > 700));
});

test("font size fits the requested share of the page width", () => {
  assert.equal(fitFontSize(5, 600, 0.5), 60);
  assert.equal(fitFontSize(0, 600, 0.5), 12);
});

test("validation", () => {
  assert.match(watermarkProblem({ kind: "text", text: " ", hasImage: false, sizePct: 50, opacity: 30 }) ?? "", /Type the watermark/);
  assert.match(watermarkProblem({ kind: "image", text: "", hasImage: false, sizePct: 50, opacity: 30 }) ?? "", /Choose an image/);
  assert.match(settingsProblem({ ...DEFAULT_WATERMARK, text: "Секретно" }, null, 3) ?? "", /Upload a font/);
  assert.match(settingsProblem({ ...DEFAULT_WATERMARK, pages: "9" }, null, 3) ?? "", /does not exist/);
});

async function textOrder(bytes: Uint8Array): Promise<string[][]> {
  const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
  const pdf = await pdfjs.getDocument({ data: bytes.slice(), verbosity: 0 }).promise;
  const out: string[][] = [];
  for (let i = 1; i <= pdf.numPages; i++) {
    const c = await (await pdf.getPage(i)).getTextContent();
    out.push(c.items.map((it) => ("str" in it ? it.str : "")).filter((s) => s.trim()));
  }
  await pdf.loadingTask.destroy();
  return out;
}

test("text watermark goes over or under the page content", async () => {
  const bytes = await makeSamplePdf({ sizes: [[600, 800], [600, 800], [600, 800]] });
  const over = await loadEditablePdf(bytes);
  assert.equal(await stampWatermark(over, { ...DEFAULT_WATERMARK, pages: "1-2" }, { totalPages: 3 }), 2);
  const o = await textOrder(await savePdf(over));
  assert.deepEqual(o[0], ["Page 1", "CONFIDENTIAL"]);
  assert.deepEqual(o[2], ["Page 3"]);
  const under = await loadEditablePdf(bytes);
  await stampWatermark(under, { ...DEFAULT_WATERMARK, layer: "under", text: "DRAFT" }, { totalPages: 3 });
  const u = await textOrder(await savePdf(under));
  assert.deepEqual(u[1], ["DRAFT", "Page 2"]);
  const tiled = await loadEditablePdf(bytes);
  await stampWatermark(tiled, { ...DEFAULT_WATERMARK, position: "tile", sizePct: 20, text: "COPY" }, { totalPages: 3 });
  const t = await textOrder(await savePdf(tiled));
  assert.ok(t[0].filter((s) => s === "COPY").length >= 6);
});
