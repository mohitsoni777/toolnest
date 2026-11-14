import { test } from "node:test";
import assert from "node:assert/strict";
import { cssMinifyOptionsFromValues, minifyCss, type CssMinifyOptions } from "./logic";

const O: CssMinifyOptions = { comments: "none", restructure: true };
const CSS = `/* header */
a {
  color : #ff0000 ;
  margin: 0px 0px 0px 0px
}
@media (max-width: 600px) {
  .b { color: red }
}
/*! keep me */`;

test("removes whitespace, comments and shortens values", async () => {
  const r = await minifyCss(CSS, O);
  assert.equal(r.output, "a{color:red;margin:0}@media (max-width:600px){.b{color:red}}");
  assert.equal(r.error, undefined);
});

test("license comments can be kept", async () => {
  const r = await minifyCss(CSS, { ...O, comments: "license" });
  assert.ok(r.output.includes("/*! keep me */"));
  assert.ok(!r.output.includes("header"));
});

test("restructuring merges duplicate rules, and can be turned off", async () => {
  const css = "a{color:red}b{margin:0}a{color:red}";
  assert.equal((await minifyCss(css, O)).output.length < (await minifyCss(css, { ...O, restructure: false })).output.length, true);
  assert.equal((await minifyCss(css, { ...O, restructure: false })).output, "a{color:red}b{margin:0}a{color:red}");
});

test("size statistics", async () => {
  const r = await minifyCss("a {\n  color: red;\n}\n", O);
  assert.equal(r.stats?.[0].value, "20 B");
  assert.equal(r.stats?.[1].value, "12 B");
  assert.equal(r.stats?.[2].label, "Saved");
});

test("invalid parts are reported with their line", async () => {
  const r = await minifyCss("a { color: red; }\n} b { c: d }", O);
  assert.equal(r.issues?.length, 1);
  assert.equal(r.issues?.[0].line, 2);
  assert.match(r.issues?.[0].message ?? "", /left out of the minified CSS/);
});

test("option mapping", () => {
  assert.deepEqual(cssMinifyOptionsFromValues({ comments: "license", restructure: false }), { comments: "license", restructure: false });
  assert.deepEqual(cssMinifyOptionsFromValues({}), { comments: "none", restructure: true });
});
