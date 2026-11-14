import { test } from "node:test";
import assert from "node:assert/strict";
import { cleanText, type CleanOptions } from "./logic";

const base: CleanOptions = { unicode: "nfc", invisible: true, unusualSpaces: true, tabs: true, collapse: true, trim: true, straighten: false, unwrap: false, dehyphen: false, emptyLines: "one", duplicates: false };
const clean = (t: string, o: Partial<CleanOptions> = {}) => cleanText(t, { ...base, ...o });

test("removes invisible characters and counts them", () => {
  const r = clean("he​llo﻿ wor­ld\u0007");
  assert.equal(r.text, "hello world");
  assert.equal(r.counts.invisible, 4);
});

test("keeps zero-width joiners so emoji survive", () => {
  assert.equal(clean("👨‍👩‍👧").text, "👨‍👩‍👧");
});

test("fixes spaces, tabs and unusual spaces", () => {
  const r = clean("  a\tb  c   d  ");
  assert.equal(r.text, "a b c d");
  assert.equal(r.counts.tabs, 1);
  assert.equal(r.counts.unusualSpaces, 2);
});

test("collapses blank lines to one by default and can remove all", () => {
  assert.equal(clean("a\n\n\n\nb\n\n").text, "a\n\nb");
  assert.equal(clean("a\n\n\nb", { emptyLines: "all" }).text, "a\nb");
  assert.equal(clean("a\n\n\nb", { emptyLines: "keep" }).text, "a\n\n\nb");
});

test("removes duplicate lines", () => {
  const r = clean("x\ny\nx\ny\nz", { duplicates: true });
  assert.equal(r.text, "x\ny\nz");
  assert.equal(r.counts.duplicates, 2);
});

test("unicode normalization", () => {
  assert.equal(clean("é").text, "é");
  assert.equal(clean("ﬁne ① Ａ", { unicode: "nfkc" }).text, "fine 1 A");
  assert.equal(clean("é", { unicode: "off" }).text, "é");
});

test("straightens curly quotes and dashes", () => {
  const r = clean("“Hi” – it’s… ok — yes", { straighten: true });
  assert.equal(r.text, '"Hi" - it\'s... ok - yes');
  assert.ok(r.counts.straightened >= 6);
});

test("joins hard-wrapped lines but keeps paragraphs and bullets", () => {
  const t = "This is a long\nsentence from a PDF.\n\nSecond paragraph\n- bullet one\n- bullet two";
  assert.equal(clean(t, { unwrap: true }).text, "This is a long sentence from a PDF.\n\nSecond paragraph\n- bullet one\n- bullet two");
});

test("dehyphenation re-joins split words only when asked", () => {
  assert.equal(clean("informa-\ntion is key", { unwrap: true, dehyphen: true }).text, "information is key");
  assert.equal(clean("informa-\ntion is key", { unwrap: true }).text, "informa- tion is key");
  assert.equal(clean("well-\nKnown", { unwrap: true, dehyphen: true }).text, "well- Known");
});

test("clean text reports nothing", () => {
  const r = clean("Already clean.\nSecond line.");
  assert.equal(r.text, "Already clean.\nSecond line.");
  assert.deepEqual(r.summary, []);
  assert.equal(clean("").text, "");
});
