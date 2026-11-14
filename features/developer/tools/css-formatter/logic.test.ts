import { test } from "node:test";
import assert from "node:assert/strict";
import { cssOptionsFromValues, formatCss, type CssFormatOptions } from "./logic";

const O: CssFormatOptions = { language: "css", indent: 2, singleQuote: false };

test("formats minified CSS", async () => {
  const r = await formatCss("a{color:red;background:URL(x.png)}@media (max-width:600px){.b{margin:0 auto}}", O);
  assert.equal(r.output, "a {\n  color: red;\n  background: URL(x.png);\n}\n@media (max-width: 600px) {\n  .b {\n    margin: 0 auto;\n  }\n}");
  assert.equal(r.error, undefined);
  assert.equal(r.issues?.length, 0);
});

test("indent, tabs and quote style", async () => {
  assert.equal((await formatCss("a{b:c}", { ...O, indent: 4 })).output, "a {\n    b: c;\n}");
  assert.equal((await formatCss("a{b:c}", { ...O, indent: "tab" })).output, "a {\n\tb: c;\n}");
  assert.ok((await formatCss('a{content:"x"}', { ...O, singleQuote: true })).output.includes("content: 'x'"));
});

test("SCSS and Less nesting", async () => {
  const s = await formatCss("a{color:red;b{c:d}}", { ...O, language: "scss" });
  assert.equal(s.output, "a {\n  color: red;\n  b {\n    c: d;\n  }\n}");
  const l = await formatCss("@c:red;a{color:@c}", { ...O, language: "less" });
  assert.equal(l.error, undefined);
});

test("syntax error has line and column", async () => {
  const r = await formatCss("a {\n  color: red;\n", O);
  assert.ok(r.error);
  assert.equal(r.error?.line, 1);
  assert.match(r.error?.message ?? "", /Unclosed block/);
  assert.ok(r.snippet);
});

test("reports parts a browser would skip", async () => {
  const r = await formatCss("a { : x }\nb { c: d }", O);
  assert.equal(r.error, undefined);
  assert.equal(r.issues?.length, 1);
  assert.equal(r.issues?.[0].line, 1);
});

test("a stray closing brace is a syntax error with its line", async () => {
  const r = await formatCss("a { color: red; }\n} b { c: d }", O);
  assert.match(r.error?.message ?? "", /Unexpected }/);
  assert.equal(r.error?.line, 2);
});

test("option mapping", () => {
  assert.deepEqual(cssOptionsFromValues({ language: "scss", indent: "tab", quotes: "single" }), { language: "scss", indent: "tab", singleQuote: true });
  assert.equal(cssOptionsFromValues({}).language, "css");
});
