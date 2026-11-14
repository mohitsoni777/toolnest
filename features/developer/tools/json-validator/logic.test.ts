import { test } from "node:test";
import assert from "node:assert/strict";
import { reportToJson, reportToMarkdown, reportToText, validateJson } from "./logic";

const WHEN = new Date("2026-01-02T03:04:05.000Z");

test("valid JSON gets stats and root type", async () => {
  const r = await validateJson('{"a":[1,"x",true,null],"b":{}}');
  assert.equal(r.valid, true);
  assert.equal(r.rootType, "Object");
  assert.equal(r.stats?.keys, 2);
  assert.equal(r.warnings.length, 0);
});

test("scalars and arrays are valid roots", async () => {
  assert.equal((await validateJson("42")).rootType, "Number");
  assert.equal((await validateJson('"hi"')).rootType, "String");
  assert.equal((await validateJson("null")).rootType, "Null");
  assert.equal((await validateJson("[]")).rootType, "Array");
});

test("invalid JSON reports line, column, snippet and a fix", async () => {
  const r = await validateJson('{\n  "name": "Ada"\n  "age": 36\n}');
  assert.equal(r.valid, false);
  assert.equal(r.error?.line, 3);
  assert.equal(r.error?.column, 3);
  assert.ok(r.error?.snippet.includes('"age"'));
  assert.ok(r.fix);
  assert.deepEqual(JSON.parse(r.fix!.text), { name: "Ada", age: 36 });
});

test("warnings for duplicate keys and big numbers", async () => {
  const r = await validateJson('{"a":1,\n"a":2,\n"id":12345678901234567890}');
  assert.equal(r.valid, true);
  assert.deepEqual(r.warnings.map((w) => w.kind), ["duplicate-key", "precision"]);
  assert.equal(r.warnings[0].line, 2);
});

test("reports render in three formats", async () => {
  const r = await validateJson('{"a": }');
  assert.match(reportToText(r, WHEN), /Error at line 1, column 7/);
  assert.match(reportToMarkdown(r, WHEN), /## Error at line 1/);
  const j = JSON.parse(reportToJson(r, WHEN));
  assert.equal(j.valid, false);
  assert.equal(j.error.line, 1);
});
