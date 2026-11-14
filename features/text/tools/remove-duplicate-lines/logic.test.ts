import { test } from "node:test";
import assert from "node:assert/strict";
import { duplicatesCsv, removeDuplicateLines } from "./logic";

const o = { keep: "first" as const, ignoreCase: false, spaces: "trim" as const, removeBlank: false };

test("removes exact duplicates keeping the first", () => {
  const r = removeDuplicateLines("apple\nbanana\napple\ncherry\nbanana\napple", o);
  assert.equal(r.text, "apple\nbanana\ncherry");
  assert.deepEqual([r.before, r.after, r.removed], [6, 3, 3]);
  assert.deepEqual(r.groups, [{ text: "apple", count: 3, firstLine: 1 }, { text: "banana", count: 2, firstLine: 2 }]);
});

test("keep last occurrence", () => {
  assert.equal(removeDuplicateLines("a\nb\na", { ...o, keep: "last" }).text, "b\na");
});

test("ignore case and spaces", () => {
  assert.equal(removeDuplicateLines("Apple\napple\n  APPLE  ", { ...o, ignoreCase: true }).text, "Apple");
  assert.equal(removeDuplicateLines("Apple\napple", o).text, "Apple\napple");
  assert.equal(removeDuplicateLines("a b\nab", { ...o, spaces: "all" }).removed, 1);
  assert.equal(removeDuplicateLines("a\n a", { ...o, spaces: "exact" }).removed, 0);
});

test("blank lines are kept unless removal is chosen", () => {
  assert.equal(removeDuplicateLines("a\n\na\n\nb", o).text, "a\n\n\nb");
  assert.equal(removeDuplicateLines("a\n\na\n\nb", { ...o, removeBlank: true }).text, "a\nb");
});

test("line details mark kept, repeated and removed lines", () => {
  const r = removeDuplicateLines("x\ny\nx", o);
  assert.deepEqual(r.lines.map((l) => [l.status, l.repeated, l.of]), [["kept", true, undefined], ["kept", false, undefined], ["duplicate", true, 1]]);
});

test("csv of duplicates quotes commas", () => {
  const r = removeDuplicateLines('hi, there\nhi, there', o);
  assert.equal(duplicatesCsv(r), 'Line,Times found,First line number\r\n"hi, there",2,1');
});
