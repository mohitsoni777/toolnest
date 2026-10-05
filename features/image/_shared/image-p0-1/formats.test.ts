import { test } from "node:test";
import assert from "node:assert/strict";
import { aspectLabel, assertCanvasSize, fitScale, inputFormatLabel, outputName, sameFormat, savingsText, svgWithSize } from "./formats";

test("format labels come from the MIME type, then the extension", () => {
  assert.equal(inputFormatLabel("image/jpeg", "a.bin"), "JPG");
  assert.equal(inputFormatLabel("", "IMG_0001.HEIC"), "HEIC");
  assert.equal(inputFormatLabel("", "scan.tif"), "TIFF");
  assert.equal(inputFormatLabel("", "noext"), "Unknown");
});

test("same-format output only for formats a canvas can write", () => {
  assert.equal(sameFormat("image/png"), "png");
  assert.equal(sameFormat("image/jpeg"), "jpeg");
  assert.equal(sameFormat("", "photo.webp"), "webp");
  assert.equal(sameFormat("image/gif"), null);
  assert.equal(sameFormat("image/heic"), null);
});

test("aspect ratios reduce to whole numbers or a decimal ratio", () => {
  assert.equal(aspectLabel(4000, 3000), "4:3");
  assert.equal(aspectLabel(1920, 1080), "16:9");
  assert.equal(aspectLabel(1080, 1350), "4:5");
  assert.equal(aspectLabel(1200, 630), "1.9:1");
  assert.equal(aspectLabel(0, 10), "—");
});

test("fit scale never enlarges past the limit", () => {
  assert.equal(fitScale(4000, 3000, 800, 800), 0.2);
  assert.equal(fitScale(100, 50, 800, 800), 1);
  assert.equal(fitScale(100, 50, 800, 800, 4), 4);
});

test("canvas size guard", () => {
  assert.doesNotThrow(() => assertCanvasSize(16384, 1000));
  assert.throws(() => assertCanvasSize(20000, 10), /16,384/);
  assert.throws(() => assertCanvasSize(0, 10));
});

test("svg gets a pixel size from its viewBox", () => {
  const out = svgWithSize('<?xml version="1.0"?><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 12" width="100%"><path d="M0 0"/></svg>');
  assert.ok(out);
  assert.match(out, /<svg width="1024" height="512" xmlns/);
  assert.ok(!out.includes('width="100%"'));
  assert.equal(svgWithSize("<html></html>"), null);
  // Without a viewBox the default 300 × 150 is used, unscaled.
  assert.match(svgWithSize("<svg><rect/></svg>") ?? "", /width="300" height="150"/);
});

test("output names and savings text", () => {
  assert.equal(outputName("photo.final.jpg", "-rotated", "png"), "photo.final-rotated.png");
  assert.equal(outputName(".hidden", "", "jpg"), ".hidden.jpg");
  assert.equal(savingsText(1000, 380), "62% smaller");
  assert.equal(savingsText(1000, 1100), "10% larger");
  assert.equal(savingsText(1000, 999), "same size");
});
