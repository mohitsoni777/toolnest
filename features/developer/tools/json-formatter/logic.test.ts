import { test } from "node:test";
import assert from "node:assert/strict";
import { formatJson, lineMatches } from "./logic";

test("beautify and minify modes", async () => {
  const a = await formatJson('{"a":[1,2]}', { mode: "beautify", indent: "2" });
  assert.equal(a.output, '{\n  "a": [\n    1,\n    2\n  ]\n}');
  const b = await formatJson('{ "a" : [ 1, 2 ] }', { mode: "minify" });
  assert.equal(b.output, '{"a":[1,2]}');
});

test("returns the parsed tree for the tree view", async () => {
  const r = await formatJson('{"a":1}', {});
  assert.equal(r.root?.kind, "object");
});

test("error with line, column and fix", async () => {
  const r = await formatJson("{\n  'a': 1\n}", {});
  assert.equal(r.error?.line, 2);
  assert.equal(r.error?.column, 3);
  assert.ok(r.fix);
});

test("line search", () => {
  const text = '{\n  "name": "Ada",\n  "alias": "ada"\n}';
  assert.deepEqual(lineMatches(text, "ADA"), [2, 3]);
  assert.deepEqual(lineMatches(text, "zzz"), []);
  assert.deepEqual(lineMatches(text, ""), []);
});
