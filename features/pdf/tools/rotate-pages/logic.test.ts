import { test } from "node:test";
import assert from "node:assert/strict";
import { loadEditablePdf, savePdf } from "@/features/pdf/_shared/pdf-p0-1/pdf-doc";
import { makeSamplePdf } from "@/features/pdf/_shared/pdf-p0-1/test-helpers";
import { addRotation, changedPages, clearRotation, customRotationLayout, rotationLabel } from "./logic";
import { applyRotations } from "./rotate";

const near = (a: number, b: number, eps = 0.01) => assert.ok(Math.abs(a - b) < eps, `${a} ≈ ${b}`);

test("rotations accumulate and wrap at 360°", () => {
  let m = addRotation({}, [0, 2], 90);
  m = addRotation(m, [2], 270);
  assert.deepEqual(m, { 0: 90 });
  m = addRotation(m, [1], -90);
  assert.deepEqual(m, { 0: 90, 1: 270 });
  assert.deepEqual(changedPages(m), [0, 1]);
  assert.deepEqual(clearRotation(m, [0, 5]), { 1: 270 });
  assert.equal(rotationLabel(270), "270°");
  assert.equal(rotationLabel(12.5), "12.5°");
  assert.equal(rotationLabel(360), "");
});

test("custom-angle layout fits or expands the page", () => {
  const expand = customRotationLayout(600, 800, 600, 800, 0, 30, "expand");
  near(expand.pageW, 600 * Math.cos(Math.PI / 6) + 800 * 0.5);
  near(expand.pageH, 600 * 0.5 + 800 * Math.cos(Math.PI / 6));
  assert.equal(expand.scale, 1);
  assert.equal(expand.ccw, -30);
  const fit = customRotationLayout(600, 800, 600, 800, 0, 30, "fit");
  assert.equal(fit.pageW, 600);
  assert.equal(fit.pageH, 800);
  assert.ok(fit.scale < 1);
});

/** Text direction (degrees, y up) of the first text item on each page. */
async function textAngles(bytes: Uint8Array): Promise<{ angles: number[]; sizes: [number, number][] }> {
  const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
  const doc = await pdfjs.getDocument({ data: bytes.slice(), verbosity: 0 }).promise;
  const angles: number[] = [];
  const sizes: [number, number][] = [];
  for (let i = 1; i <= doc.numPages; i++) {
    const page = await doc.getPage(i);
    const vp = page.getViewport({ scale: 1 });
    sizes.push([Math.round(vp.width), Math.round(vp.height)]);
    const content = await page.getTextContent();
    const item = content.items.find((it) => "str" in it && it.str.trim());
    const t = item && "transform" in item ? (item.transform as number[]) : [1, 0, 0, 1, 0, 0];
    // Apply the page's own /Rotate the way a reader would (clockwise).
    angles.push(Math.round((Math.atan2(t[1], t[0]) * 180) / Math.PI - page.rotate));
  }
  await doc.loadingTask.destroy();
  return { angles, sizes };
}

test("right angles set /Rotate and custom angles redraw the page", async () => {
  const bytes = await makeSamplePdf({ sizes: [[600, 800], [600, 800], [600, 800]], rotations: [0, 90, 0] });
  const doc = await loadEditablePdf(bytes);
  const result = await applyRotations(doc, { 0: 90, 1: 30, 2: 330 }, "expand");
  assert.deepEqual(result, { simple: 1, custom: 2 });
  const out = await textAngles(await savePdf(doc));
  // Page 1: turned 90° clockwise -> text runs downward (-90°).
  assert.equal(out.angles[0], -90);
  assert.deepEqual(out.sizes[0], [800, 600]);
  // Page 2 was already shown at 90°; 30° more makes 120° clockwise.
  assert.equal(out.angles[1], -120);
  // Page 3: 330° clockwise is 30° counter-clockwise.
  assert.equal(out.angles[2], 30);
  const w = Math.round(600 * Math.cos(Math.PI / 6) + 800 * 0.5);
  const h = Math.round(600 * 0.5 + 800 * Math.cos(Math.PI / 6));
  assert.deepEqual(out.sizes[2], [w, h]);
});
