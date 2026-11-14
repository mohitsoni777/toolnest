import { test } from "node:test";
import assert from "node:assert/strict";
import { removeBlankLines } from "./logic";

test("removes every empty line", () => {
  const r = removeBlankLines("one\n\ntwo\n\n\nthree\n", { mode: "all", whitespaceOnly: true });
  assert.equal(r.text, "one\ntwo\nthree");
  assert.deepEqual([r.before, r.after, r.removed], [6, 3, 3]);
});

test("keeps one blank line between paragraphs", () => {
  const r = removeBlankLines("one\n\n\n\ntwo\nthree\n\nfour", { mode: "one", whitespaceOnly: true });
  assert.equal(r.text, "one\n\ntwo\nthree\n\nfour");
  assert.equal(r.removed, 2);
});

test("lines with only spaces count as empty unless switched off", () => {
  assert.equal(removeBlankLines("a\n   \t\nb", { mode: "all", whitespaceOnly: true }).text, "a\nb");
  assert.equal(removeBlankLines("a\n   \nb", { mode: "all", whitespaceOnly: false }).text, "a\n   \nb");
});

test("leading and trailing blank lines are dropped in keep-one mode", () => {
  assert.equal(removeBlankLines("\n\n\nfirst\n\n\n", { mode: "one", whitespaceOnly: true }).text, "first");
});

test("windows line endings and empty input", () => {
  assert.equal(removeBlankLines("a\r\n\r\nb", { mode: "all", whitespaceOnly: true }).text, "a\nb");
  const r = removeBlankLines("", { mode: "all", whitespaceOnly: true });
  assert.deepEqual([r.text, r.before, r.after], ["", 0, 0]);
});
