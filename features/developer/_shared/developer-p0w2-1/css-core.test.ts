import { test } from "node:test";
import assert from "node:assert/strict";
import { cssParseWarnings } from "./css-core";

test("valid CSS has no warnings", async () => {
  assert.deepEqual(await cssParseWarnings("a { color: red; } @media (max-width: 600px) { .b { margin: 0 } }"), []);
});

test("finds a stray brace with its position", async () => {
  const w = await cssParseWarnings("a { color: red; }\n} b { c: d }");
  assert.equal(w.length, 1);
  assert.equal(w[0].line, 2);
  assert.match(w[0].message, /skip this part/);
});

test("finds a declaration with no property", async () => {
  const w = await cssParseWarnings("a { : x }\nb { c: d }");
  assert.equal(w[0].line, 1);
});
