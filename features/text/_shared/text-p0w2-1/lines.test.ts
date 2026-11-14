import { test } from "node:test";
import assert from "node:assert/strict";
import { cleanSpaces, dedupeLines, removeEmptyLines, toLines } from "./lines";

const base = { collapse: true, trim: true, tabs: "space" as const, unusual: true, beforePunct: false, keepLines: true };

test("cleanSpaces collapses, trims and converts tabs per line", () => {
  const r = cleanSpaces("  Hello   world \t \n\n\tTwo  words  ", base);
  assert.equal(r.text, "Hello world\n\nTwo words");
  assert.equal(r.tabs, 2);
  assert.equal(r.unusual, 2);
  assert.ok(r.removedChars > 0);
});

test("cleanSpaces can join everything into one line", () => {
  assert.equal(cleanSpaces("a  b\n\n c\n", { ...base, keepLines: false }).text, "a b c");
});

test("cleanSpaces can remove tabs and spaces before punctuation", () => {
  assert.equal(cleanSpaces("a\tb , c !", { ...base, tabs: "remove", beforePunct: true }).text, "ab, c!");
});

test("removeEmptyLines modes", () => {
  const t = "a\n\n\n b\n  \nc\n";
  assert.equal(removeEmptyLines(t, { mode: "all", whitespaceOnly: true }).text, "a\n b\nc");
  assert.equal(removeEmptyLines(t, { mode: "one", whitespaceOnly: true }).text, "a\n\n b\n\nc");
  assert.equal(removeEmptyLines(t, { mode: "all", whitespaceOnly: false }).text, "a\n b\n  \nc");
  const r = removeEmptyLines("\n\na\n\n", { mode: "one", whitespaceOnly: true });
  assert.equal(r.text, "a");
  assert.equal(r.removed, r.before - r.after);
});

test("toLines ignores one trailing line break", () => {
  assert.deepEqual(toLines("a\nb\n"), ["a", "b"]);
  assert.deepEqual(toLines(""), []);
});

test("dedupeLines keeps first or last occurrence", () => {
  const opts = { keep: "first" as const, ignoreCase: false, spaces: "exact" as const, removeBlank: false };
  assert.equal(dedupeLines("a\nb\na\nc\nb", opts).text, "a\nb\nc");
  assert.equal(dedupeLines("a\nb\na\nc\nb", { ...opts, keep: "last" }).text, "a\nc\nb");
});

test("dedupeLines ignore case and spaces, keeps blank lines", () => {
  const r = dedupeLines("Apple\napple \n\nAPPLE\n\nPear", { keep: "first", ignoreCase: true, spaces: "trim", removeBlank: false });
  assert.equal(r.text, "Apple\n\n\nPear");
  assert.equal(r.removed, 2);
  assert.deepEqual(r.groups, [{ text: "Apple", count: 3, firstLine: 1 }]);
  const exact = dedupeLines("a\na ", { keep: "first", ignoreCase: false, spaces: "exact", removeBlank: false });
  assert.equal(exact.removed, 0);
  assert.equal(dedupeLines("a b\nab", { keep: "first", ignoreCase: false, spaces: "all", removeBlank: false }).removed, 1);
});

test("dedupeLines can drop blank lines", () => {
  assert.equal(dedupeLines("a\n\nb", { keep: "first", ignoreCase: false, spaces: "trim", removeBlank: true }).text, "a\nb");
});
