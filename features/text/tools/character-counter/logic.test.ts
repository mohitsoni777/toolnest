import { test } from "node:test";
import assert from "node:assert/strict";
import { countChars, resolveLimit, statsToReport } from "./logic";

test("classifies letters, digits, spaces and symbols", () => {
  const s = countChars("Hello, World 2026!\n\tOk");
  assert.equal(s.letters, 12);
  assert.equal(s.digits, 4);
  assert.equal(s.spaces, 2);
  assert.equal(s.tabs, 1);
  assert.equal(s.lineBreaks, 1);
  assert.equal(s.symbols, 2);
  assert.equal(s.characters, 22);
  assert.equal(s.charactersNoSpaces, 18);
  assert.equal(s.lines, 2);
});

test("emoji count once but have several code points", () => {
  const s = countChars("a👨‍👩‍👧😀");
  assert.equal(s.characters, 3);
  assert.equal(s.emojis, 2);
  assert.equal(s.codePoints, 7);
  assert.ok(s.utf16Units > s.codePoints);
  assert.equal(s.utf8Bytes, 1 + 18 + 4);
});

test("accented letters and invisible characters", () => {
  const s = countChars("é​x");
  assert.equal(s.letters, 2);
  assert.equal(s.invisible, 1);
  assert.equal(countChars("a\r\nb").lineBreaks, 1);
});

test("non-breaking space is a space, not a symbol", () => {
  assert.equal(countChars("a b").spaces, 1);
});

test("top characters and unique count", () => {
  const s = countChars("aab b");
  assert.equal(s.unique, 3);
  assert.deepEqual(s.top, [{ char: "a", count: 2 }, { char: "b", count: 2 }]);
});

test("empty text and limits", () => {
  const s = countChars("");
  assert.equal(s.characters, 0);
  assert.equal(s.utf8Bytes, 0);
  assert.equal(resolveLimit("x", null), 280);
  assert.equal(resolveLimit("custom", 50.7), 50);
  assert.equal(resolveLimit("custom", null), null);
  assert.equal(resolveLimit("none", null), null);
  assert.match(statsToReport(s), /Characters \(with spaces\): 0/);
});
