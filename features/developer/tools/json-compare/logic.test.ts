import { test } from "node:test";
import assert from "node:assert/strict";
import { buildRows, changesToText, collapseRows, compareJson, diffExport, type CompareOptions } from "./logic";

const BASE: CompareOptions = { ignoreFormatting: true, ignoreKeyOrder: false, ignoreArrayOrder: false };

test("identical documents with different formatting", () => {
  const r = compareJson('{"a":1,"b":[1,2]}', '{\n  "a": 1,\n  "b": [1, 2]\n}', BASE);
  assert.equal(r.identical, true);
  assert.equal(r.changes.length, 0);
});

test("finds added, removed and changed paths", () => {
  const r = compareJson('{"a":1,"b":{"x":1},"c":[1,2]}', '{"a":2,"b":{"y":1},"c":[1,2,3]}', BASE);
  assert.deepEqual(r.counts, { added: 2, removed: 1, changed: 1, reordered: 0 });
  assert.equal(changesToText(r.changes), "~ $.a: 1 -> 2\n- $.b.x: 1\n+ $.b.y: 1\n+ $.c[2]: 3");
});

test("key order only matters when not ignored", () => {
  const a = '{"a":1,"b":2}';
  const b = '{"b":2,"a":1}';
  const strict = compareJson(a, b, BASE);
  assert.equal(strict.counts.reordered, 1);
  assert.equal(strict.identical, false);
  const loose = compareJson(a, b, { ...BASE, ignoreKeyOrder: true });
  assert.equal(loose.identical, true);
});

test("array order can be ignored", () => {
  const a = '{"t":[3,1,2]}';
  const b = '{"t":[1,2,3]}';
  assert.equal(compareJson(a, b, BASE).changes.length, 3);
  assert.equal(compareJson(a, b, { ...BASE, ignoreArrayOrder: true }).identical, true);
});

test("raw text mode sees whitespace differences", () => {
  const r = compareJson('{"a":1}', '{ "a": 1 }', { ...BASE, ignoreFormatting: false });
  assert.equal(r.changes.length, 0);
  assert.equal(r.onlyFormatting, true);
  assert.equal(r.identical, false);
});

test("reports which side is invalid", () => {
  const r = compareJson('{"a":1}', '{"a":', BASE);
  assert.equal(r.error?.side, "right");
  const l = compareJson("{'a':1}", "{}", BASE);
  assert.equal(l.error?.side, "left");
  assert.equal(l.error?.line, 1);
});

test("aligned rows pair changed lines and mark word differences", () => {
  const rows = buildRows('{\n  "a": 1,\n  "b": 2\n}', '{\n  "a": 1,\n  "b": 3\n}');
  assert.deepEqual(rows.map((r) => r.kind), ["equal", "equal", "change", "equal"]);
  const change = rows[2];
  assert.ok(change.kind === "change");
  if (change.kind === "change") {
    assert.ok(change.left.parts?.some((p) => p.changed && p.text === "2"));
    assert.ok(change.right.parts?.some((p) => p.changed && p.text === "3"));
    assert.equal(change.left.no, 3);
    assert.equal(change.right.no, 3);
  }
});

test("unequal block sizes give remove and add rows", () => {
  const rows = buildRows("a\nb\nc", "a\nx");
  assert.deepEqual(rows.map((r) => r.kind), ["equal", "change", "remove"]);
});

test("collapse keeps context around changes", () => {
  const left = Array.from({ length: 20 }, (_, i) => `l${i}`).join("\n");
  const right = left.replace("l10", "CHANGED");
  const rows = collapseRows(buildRows(left, right), 2);
  assert.deepEqual(rows.map((r) => r.kind), ["skip", "equal", "equal", "change", "equal", "equal", "skip"]);
  const first = rows[0];
  assert.ok(first.kind === "skip" && first.count === 8);
});

test("exports", () => {
  const r = compareJson('{"a":1}', '{"a":2}', BASE);
  assert.match(diffExport(r, "unified").text, /^===+\n--- original.json\n\+\+\+ changed.json\n@@ -1,3 \+1,3 @@/);
  assert.equal(JSON.parse(diffExport(r, "list-json").text)[0].path, "$.a");
  assert.equal(diffExport(r, "list-text").filename, "json-changes.txt");
});
