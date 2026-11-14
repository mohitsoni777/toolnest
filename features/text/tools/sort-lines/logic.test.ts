import { test } from "node:test";
import assert from "node:assert/strict";
import { leadingNumber, shuffleSeeded, sortLines, type SortOptions } from "./logic";

const base: SortOptions = { mode: "az", ignoreCase: true, ignoreEdgeSpaces: true, removeDuplicates: false, removeEmpty: true, locale: "en" };
const sort = (t: string, o: Partial<SortOptions> = {}) => sortLines(t, { ...base, ...o }).text;

test("A to Z and Z to A ignoring case", () => {
  assert.equal(sort("banana\nApple\ncherry"), "Apple\nbanana\ncherry");
  assert.equal(sort("banana\nApple\ncherry", { mode: "za" }), "cherry\nbanana\nApple");
});

test("case-sensitive order puts lowercase before uppercase for equal letters", () => {
  assert.equal(sort("b\nA\na\nB", { ignoreCase: false }), "a\nA\nb\nB");
});

test("accented letters sort next to their base letter", () => {
  assert.equal(sort("zebra\népée\nelephant\neagle"), "eagle\nelephant\népée\nzebra");
});

test("numeric sorting uses the first number in each line", () => {
  assert.equal(sort("10 apples\n2 pears\n-5 plums\n1,000 figs\n3.5 kiwis\nnone", { mode: "num-asc" }), "-5 plums\n2 pears\n3.5 kiwis\n10 apples\n1,000 figs\nnone");
  assert.equal(sort("2\n10\nabc\n1", { mode: "num-desc" }), "10\n2\n1\nabc");
  assert.equal(sortLines("1\nx\ny", { ...base, mode: "num-asc" }).withoutNumber, 2);
});

test("a hyphen inside a word is not a minus sign", () => {
  assert.equal(leadingNumber("item-5"), 5);
  assert.equal(leadingNumber("temp -5"), -5);
  assert.equal(leadingNumber("no digits"), null);
});

test("natural order puts file2 before file10", () => {
  assert.equal(sort("file10\nfile2\nfile1", { mode: "natural" }), "file1\nfile2\nfile10");
  assert.equal(sort("file10\nfile2\nfile1", { mode: "az" }), "file1\nfile10\nfile2");
});

test("length and reverse", () => {
  assert.equal(sort("ccc\na\nbb", { mode: "length-asc" }), "a\nbb\nccc");
  assert.equal(sort("ccc\na\nbb", { mode: "length-desc" }), "ccc\nbb\na");
  assert.equal(sort("one\ntwo\nthree", { mode: "reverse" }), "three\ntwo\none");
});

test("remove duplicates and empty lines", () => {
  const r = sortLines("b\n\na\nB\n  \na", { ...base, removeDuplicates: true });
  assert.equal(r.text, "a\nb");
  assert.equal(r.duplicatesRemoved, 2);
  assert.equal(r.emptyRemoved, 2);
  assert.equal(sort("b\na\nb", { removeDuplicates: false }), "a\nb\nb");
  assert.equal(sort("b\n\na", { removeEmpty: false }), "\na\nb");
});

test("ignoring edge spaces keeps original lines", () => {
  assert.equal(sort("  b\na", { ignoreEdgeSpaces: true }), "a\n  b");
  assert.equal(sort("  b\na", { ignoreEdgeSpaces: false }), "  b\na");
});

test("seeded shuffle is repeatable and keeps every line", () => {
  const items = Array.from({ length: 20 }, (_, i) => String(i));
  const a = shuffleSeeded(items, [1, 2, 3, 4]);
  assert.deepEqual(a, shuffleSeeded(items, [1, 2, 3, 4]));
  assert.notDeepEqual(a, shuffleSeeded(items, [9, 8, 7, 6]));
  assert.deepEqual([...a].sort(), [...items].sort());
  assert.notDeepEqual(a, items);
});

test("empty input", () => {
  const r = sortLines("", base);
  assert.deepEqual([r.text, r.before, r.after], ["", 0, 0]);
});
