import { test } from "node:test";
import assert from "node:assert/strict";
import { apiBase, errorMessage, looksLikePub, outputName } from "./logic";

test("detects OLE2 header", () => {
  assert.equal(looksLikePub(new Uint8Array([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1, 0])), true);
  assert.equal(looksLikePub(new TextEncoder().encode("%PDF-1.7")), false);
  assert.equal(looksLikePub(new Uint8Array([])), false);
});

test("output names", () => {
  assert.equal(outputName("Flyer 2024.pub", "pptx"), "Flyer 2024.pptx");
  assert.equal(outputName("newsletter.PUB", "pdf"), "newsletter.pdf");
});

test("api base", () => {
  assert.equal(apiBase("https://x.onrender.com/"), "https://x.onrender.com");
  assert.equal(apiBase(""), null);
  assert.equal(apiBase(undefined), null);
  assert.equal(apiBase("x.com"), null);
});

test("error messages", () => {
  assert.equal(errorMessage(415, '{"detail":"This is not a Microsoft Publisher (.pub) file."}'), "This is not a Microsoft Publisher (.pub) file.");
  assert.match(errorMessage(413, ""), /40 MB/);
  assert.match(errorMessage(503, "busy"), /try again/);
  assert.match(errorMessage(500, "<html>"), /error 500/);
});
