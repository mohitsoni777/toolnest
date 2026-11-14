import { test } from "node:test";
import assert from "node:assert/strict";
import { beautifyJson } from "./logic";

test("beautifies minified JSON with the chosen indent", async () => {
  const r = await beautifyJson('{"a":[1,2],"b":{"c":null}}', { indent: "4" });
  assert.equal(r.output, '{\n    "a": [\n        1,\n        2\n    ],\n    "b": {\n        "c": null\n    }\n}');
});

test("tab indent, sorting and compact arrays", async () => {
  const r = await beautifyJson('{"b":[1,2,3],"a":1}', { indent: "tab", sortKeys: true, compact: true });
  assert.equal(r.output, '{\n\t"a": 1,\n\t"b": [1, 2, 3]\n}');
});

test("keeps big numbers and decodes unicode only when asked", async () => {
  const r = await beautifyJson('{"id":12345678901234567890,"n":"caf\\u00e9"}', { indent: "2" });
  assert.ok(r.output.includes("12345678901234567890"));
  assert.ok(r.output.includes("caf\\u00e9"));
  const d = await beautifyJson('{"n":"caf\\u00e9"}', { indent: "2", decodeUnicode: true });
  assert.ok(d.output.includes("café"));
});

test("invalid JSON gives an error with a position", async () => {
  const r = await beautifyJson('{"a": }', {});
  assert.ok(r.error);
  assert.equal(r.error?.line, 1);
});
