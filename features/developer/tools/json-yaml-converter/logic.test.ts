import { test } from "node:test";
import assert from "node:assert/strict";
import { convertJsonYaml, detectFormat, optionsFromValues, type ConvertOptions } from "./logic";

const O: ConvertOptions = { direction: "auto", yamlIndent: 2, jsonIndent: 2, sortKeys: false, lineWidth: -1 };

test("JSON to YAML", async () => {
  const r = await convertJsonYaml('{"name":"Ada","tags":["a","b"],"meta":{"x":1,"empty":null},"answer":"yes","ok":true}', O);
  assert.equal(r.detected, "json");
  assert.equal(r.output, "name: Ada\ntags:\n  - a\n  - b\nmeta:\n  x: 1\n  empty: null\nanswer: 'yes'\nok: true");
});

test("YAML to JSON", async () => {
  const r = await convertJsonYaml("name: Ada\ntags:\n  - a\n  - b\nn: {x: 1}\nversion: 1.10\n", O);
  assert.equal(r.detected, "yaml");
  assert.deepEqual(JSON.parse(r.output), { name: "Ada", tags: ["a", "b"], n: { x: 1 }, version: 1.1 });
});

test("detects the format", async () => {
  assert.equal(await detectFormat('{"a":1}'), "json");
  assert.equal(await detectFormat("a: 1"), "yaml");
  assert.equal(await detectFormat("{a: 1}"), "yaml");
  assert.equal(await detectFormat('{"a": }'), "json");
  assert.equal(await detectFormat('["a", "b",]'), "json");
});

test("forced direction overrides detection", async () => {
  const r = await convertJsonYaml("[1, 2]", { ...O, direction: "yaml-to-json", jsonIndent: 0 });
  assert.equal(r.output, "[1,2]");
});

test("multi-document YAML becomes an array", async () => {
  const r = await convertJsonYaml("a: 1\n---\nb: 2\n", { ...O, jsonIndent: 0 });
  assert.equal(r.output, '[{"a":1},{"b":2}]');
  assert.ok(r.issues?.some((i) => i.severity === "info"));
});

test("anchors, aliases and merge keys are expanded", async () => {
  const r = await convertJsonYaml("base: &b {x: 1}\nuse:\n  <<: *b\n  y: 2\n", { ...O, jsonIndent: 0 });
  assert.equal(r.output, '{"base":{"x":1},"use":{"x":1,"y":2}}');
});

test("sort keys", async () => {
  const r = await convertJsonYaml('{"b":1,"a":{"d":1,"c":2}}', { ...O, sortKeys: true });
  assert.equal(r.output, "a:\n  c: 2\n  d: 1\nb: 1");
});

test("YAML error has line and column", async () => {
  const r = await convertJsonYaml("a: 1\nb: [1, 2\nc: 3", { ...O, direction: "yaml-to-json" });
  assert.ok(r.error);
  assert.equal(r.error?.line, 3);
  assert.ok(r.snippet?.includes("^"));
});

test("JSON error offers a fix", async () => {
  const r = await convertJsonYaml("{'a': 1}", { ...O, direction: "json-to-yaml" });
  assert.equal(r.error?.line, 1);
  assert.ok(r.fix);
});

test("non-finite YAML numbers warn", async () => {
  const r = await convertJsonYaml("a: .inf\n", { ...O, direction: "yaml-to-json", jsonIndent: 0 });
  assert.equal(r.output, '{"a":null}');
  assert.ok(r.issues?.some((i) => /NaN or Infinity/.test(i.message)));
});

test("options mapping", () => {
  assert.deepEqual(optionsFromValues({ direction: "json-to-yaml", yamlIndent: "4", jsonIndent: "tab", sortKeys: true, lineWidth: "80" }), {
    direction: "json-to-yaml",
    yamlIndent: 4,
    jsonIndent: "tab",
    sortKeys: true,
    lineWidth: 80,
  });
  assert.equal(optionsFromValues({ jsonIndent: "0" }).jsonIndent, 0);
});
