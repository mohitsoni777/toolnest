import { test } from "node:test";
import assert from "node:assert/strict";
import { runJson } from "./json-tools";

test("beautify returns output, stats and warnings", async () => {
  const r = await runJson('{"a":1,"a":2,"id":12345678901234567890}', { mode: "beautify", indent: 2 });
  assert.equal(r.error, undefined);
  assert.ok(r.output.includes('\n  "a": 1'));
  assert.equal(r.issues?.length, 2);
  assert.equal(r.stats?.[3].label, "Depth");
});

test("minify reports savings", async () => {
  const r = await runJson('{\n  "a": 1,\n  "b": [1, 2]\n}', { mode: "minify", indent: 2 });
  assert.equal(r.output, '{"a":1,"b":[1,2]}');
  assert.equal(r.stats?.[2].label, "Saved");
});

test("errors carry position, snippet and a fix", async () => {
  const r = await runJson("{'a': 1, b: [1,2,]}", { mode: "beautify", indent: 2 });
  assert.equal(r.output, "");
  assert.equal(r.error?.line, 1);
  assert.ok(r.snippet?.includes("^"));
  assert.ok(r.fix);
  assert.deepEqual(JSON.parse(r.fix!.text), { a: 1, b: [1, 2] });
});
