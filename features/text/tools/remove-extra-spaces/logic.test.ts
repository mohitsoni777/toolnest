import { test } from "node:test";
import assert from "node:assert/strict";
import { removeExtraSpaces } from "./logic";

const o = { collapse: true, trim: true, tabs: "space" as const, unusual: true, beforePunct: false, keepLines: true };

test("collapses double spaces and trims lines but keeps paragraphs", () => {
  const r = removeExtraSpaces("  Hello    world.  \n\n  Second   paragraph.  ", o);
  assert.equal(r.text, "Hello world.\n\nSecond paragraph.");
  assert.match(r.info, /^Removed 13 characters\./);
});

test("reports tabs and unusual spaces", () => {
  const r = removeExtraSpaces("a\tb  c", o);
  assert.equal(r.text, "a b c");
  assert.match(r.info, /Handled 1 tab\./);
  assert.match(r.info, /Replaced 2 unusual spaces/);
});

test("tidy text reports nothing to clean", () => {
  const r = removeExtraSpaces("Already tidy.\nSecond line.", o);
  assert.equal(r.text, "Already tidy.\nSecond line.");
  assert.match(r.info, /Nothing to clean/);
});

test("single line mode joins everything", () => {
  assert.equal(removeExtraSpaces("one\n  two\n\nthree ", { ...o, keepLines: false }).text, "one two three");
});

test("keeping tabs leaves them in place", () => {
  assert.equal(removeExtraSpaces("a\t\tb  c", { ...o, tabs: "keep" }).text, "a\t\tb c");
});
