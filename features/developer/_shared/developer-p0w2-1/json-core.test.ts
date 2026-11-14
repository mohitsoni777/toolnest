import { test } from "node:test";
import assert from "node:assert/strict";
import { errorSnippet, jsonStats, lineCol, parseJson, precisionWarnings, printJson, repairJson, toValue } from "./json-core";

function parse(t: string) {
  const r = parseJson(t);
  assert.ok(r.ok, r.ok ? "" : r.error.message);
  return r.root;
}
function fail(t: string) {
  const r = parseJson(t);
  assert.ok(!r.ok);
  return r.error;
}

test("pretty prints with indent and keeps number literals", () => {
  const out = printJson(parse('{"a":1.0,"b":[1,2,{"c":12345678901234567890}],"d":"\\u00e9","e":{}}'), { indent: 2 });
  assert.equal(out, '{\n  "a": 1.0,\n  "b": [\n    1,\n    2,\n    {\n      "c": 12345678901234567890\n    }\n  ],\n  "d": "\\u00e9",\n  "e": {}\n}');
});

test("minifies without changing values", () => {
  const out = printJson(parse('{\n  "a" : [ 1 , 2 ],\n  "b" : { "x" : null }\n}'), { indent: 0 });
  assert.equal(out, '{"a":[1,2],"b":{"x":null}}');
});

test("tab indent, sort keys and key order of integer-like keys", () => {
  const root = parse('{"b":1,"2":2,"a":3}');
  assert.equal(printJson(root, { indent: "tab" }), '{\n\t"b": 1,\n\t"2": 2,\n\t"a": 3\n}');
  assert.equal(printJson(root, { indent: 0, sortKeys: true }), '{"2":2,"a":3,"b":1}');
});

test("compact short arrays", () => {
  const out = printJson(parse('{"n":[1,2,3],"o":{"a":1},"deep":[[1],[2]]}'), { indent: 2, compactWidth: 80 });
  assert.equal(out, '{\n  "n": [1, 2, 3],\n  "o": {"a": 1},\n  "deep": [\n    [1],\n    [2]\n  ]\n}');
});

test("decode and escape unicode", () => {
  const root = parse('{"k":"caf\\u00e9"}');
  assert.equal(printJson(root, { indent: 0, decodeUnicode: true }), '{"k":"café"}');
  assert.equal(printJson(parse('{"k":"café"}'), { indent: 0, asciiOnly: true }), '{"k":"caf\\u00e9"}');
});

test("reports precise errors", () => {
  let e = fail('{"a": 1,}');
  assert.equal(e.line, 1);
  assert.match(e.message, /Trailing comma/);
  e = fail('{\n  "a": 1\n  "b": 2\n}');
  assert.equal(e.line, 3);
  assert.equal(e.column, 3);
  assert.match(e.message, /Expected "," or "}"/);
  e = fail("{'a': 1}");
  assert.match(e.message, /double quotes/);
  assert.match(fail("[1, 2").message, /closing \]/);
  assert.match(fail('{"a": undefined}').message, /undefined/);
  assert.match(fail("").message, /empty/);
  assert.match(fail('{"a":1} x').message, /after the end/);
  assert.match(fail('{"a": 01}').message, /leading zeros/);
  assert.match(fail('"abc').message, /Unterminated/);
  assert.match(fail('{"a": 1 // c\n}').message, /Comments/);
  assert.match(fail("{a: 1}").message, /double quotes/);
});

test("finds duplicate keys with paths", () => {
  const r = parseJson('{"a":1,"b":{"x":1,"x":2},"a":3}');
  assert.ok(r.ok);
  assert.deepEqual(r.duplicates.map((d) => d.path), ["$.b.x", "$.a"]);
});

test("stats, precision and values", () => {
  const root = parse('{"a":[1,"x",true,null],"b":{"c":1}}');
  const s = jsonStats(root);
  assert.equal(s.depth, 3);
  assert.equal(s.keys, 3);
  assert.equal(s.arrays, 1);
  assert.equal(s.booleans, 1);
  assert.equal(s.nulls, 1);
  const text = '{"id": 12345678901234567890, "ok": 12345}';
  const w = precisionWarnings(parse(text), text);
  assert.equal(w.length, 1);
  assert.equal(w[0].raw, "12345678901234567890");
  assert.deepEqual(toValue(root), { a: [1, "x", true, null], b: { c: 1 } });
});

test("line and column", () => {
  assert.deepEqual(lineCol("ab\ncd", 4), { line: 2, column: 2 });
  assert.equal(errorSnippet("ab\ncd", 2, 2), "2 | cd\n     ^");
});

test("repairs broken JSON", async () => {
  const r = await repairJson("{a: 1, 'b': [1,2,], // note\n}");
  assert.ok(r.ok);
  if (r.ok) assert.deepEqual(JSON.parse(r.text), { a: 1, b: [1, 2] });
});
