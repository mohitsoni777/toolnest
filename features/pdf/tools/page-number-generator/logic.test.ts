import { test } from "node:test";
import assert from "node:assert/strict";
import { loadEditablePdf, savePdf } from "@/features/pdf/_shared/pdf-p0-1/pdf-doc";
import { makeSamplePdf } from "@/features/pdf/_shared/pdf-p0-1/test-helpers";
import { formatNumber, numberingPlan, renderLabel, resolveAlign, templateProblem, toLetters, toRoman } from "./logic";
import { DEFAULT_SETTINGS, settingsProblem, stampPageNumbers } from "./stamp-numbers";

test("roman numerals and letters", () => {
  assert.equal(toRoman(1994), "MCMXCIV");
  assert.equal(toRoman(4), "IV");
  assert.equal(toRoman(0), "0");
  assert.equal(toLetters(1), "A");
  assert.equal(toLetters(26), "Z");
  assert.equal(toLetters(28), "AB");
  assert.equal(formatNumber(9, "roman-lower"), "ix");
});

test("labels use the last printed number as the total", () => {
  assert.equal(renderLabel("Page {n} of {total}", 3, 12, "arabic"), "Page 3 of 12");
  assert.equal(renderLabel("{n}/{total}", 2, 5, "roman-upper"), "II/V");
  assert.match(templateProblem("Page") ?? "", /\{n\}/);
});

test("skipping a cover page", () => {
  const plan = numberingPlan(5, "2-", 1);
  assert.deepEqual(plan.items, [
    { index: 1, n: 1 },
    { index: 2, n: 2 },
    { index: 3, n: 3 },
    { index: 4, n: 4 },
  ]);
  assert.equal(plan.last, 4);
  assert.equal(numberingPlan(5, "2-", 2).last, 5);
  assert.throws(() => numberingPlan(5, "9", 1), /does not exist/);
});

test("outside and inside alignment mirror on facing pages", () => {
  assert.equal(resolveAlign("outside", 1), "right");
  assert.equal(resolveAlign("outside", 2), "left");
  assert.equal(resolveAlign("inside", 1), "left");
  assert.equal(resolveAlign("center", 2), "center");
});

test("settings validation", () => {
  assert.equal(settingsProblem(DEFAULT_SETTINGS, 3), null);
  assert.match(settingsProblem({ ...DEFAULT_SETTINGS, size: 200 }, 3) ?? "", /font size/);
  assert.match(settingsProblem({ ...DEFAULT_SETTINGS, format: "custom", template: "Seite" }, 3) ?? "", /\{n\}/);
});

test("numbers land at the visual bottom center, also on rotated pages", async () => {
  const bytes = await makeSamplePdf({ sizes: [[600, 800], [600, 800]], rotations: [0, 90], text: false });
  const doc = await loadEditablePdf(bytes);
  const drawn = await stampPageNumbers(doc, { ...DEFAULT_SETTINGS, marginMm: 20 }, { totalPages: 2 });
  assert.equal(drawn, 2);
  const out = await savePdf(doc);
  const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
  const pdf = await pdfjs.getDocument({ data: out.slice(), verbosity: 0 }).promise;
  for (let i = 1; i <= 2; i++) {
    const page = await pdf.getPage(i);
    const vp = page.getViewport({ scale: 1 });
    const content = await page.getTextContent();
    const item = content.items.find((it) => "str" in it && it.str.startsWith("Page"));
    assert.ok(item && "str" in item, `page ${i} has a label`);
    assert.equal(item.str, `Page ${i} of 2`);
    const point = [item.transform[4], item.transform[5]];
    pdfjs.Util.applyTransform(point, vp.transform);
    const [x, y] = point;
    // Baseline-left of a centered label near the bottom edge (y grows downward in viewport space).
    assert.ok(Math.abs(x + item.width / 2 - vp.width / 2) < 3, `centered on page ${i}: ${x}`);
    assert.ok(vp.height - y > 40 && vp.height - y < 75, `near the bottom on page ${i}: ${vp.height - y}`);
  }
  await pdf.loadingTask.destroy();
});
