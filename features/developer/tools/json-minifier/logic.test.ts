import { test } from "node:test";
import assert from "node:assert/strict";
import { minifyJson } from "./logic";

test("removes whitespace but keeps literals", async () => {
  const r = await minifyJson('{\n  "a": 1.0,\n  "b": [ 1, 2 ],\n  "s": "x y",\n  "big": 12345678901234567890\n}', {});
  assert.equal(r.output, '{"a":1.0,"b":[1,2],"s":"x y","big":12345678901234567890}');
});

test("sort keys and ascii only", async () => {
  const r = await minifyJson('{"b":"é","a":1}', { sortKeys: true, asciiOnly: true });
  assert.equal(r.output, '{"a":1,"b":"\\u00e9"}');
});

test("escaped string output round-trips", async () => {
  const r = await minifyJson('{ "a": "x" }', { asString: true });
  assert.equal(r.output, '"{\\"a\\":\\"x\\"}"');
  assert.equal(JSON.parse(r.output), '{"a":"x"}');
});

test("reports size savings", async () => {
  const r = await minifyJson('{\n  "a": 1\n}', {});
  assert.equal(r.stats?.[0].value, "12 B");
  assert.equal(r.stats?.[1].value, "7 B");
});

test("invalid input returns an error", async () => {
  const r = await minifyJson("[1, 2", {});
  assert.ok(r.error);
});
