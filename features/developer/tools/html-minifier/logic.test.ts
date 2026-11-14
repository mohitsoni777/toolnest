import { test } from "node:test";
import assert from "node:assert/strict";
import { minify } from "html-minifier-terser";
import { htmlMinifyOptionsFromValues, minifyHtml, type HtmlMinifyOptions, type MinifyFn } from "./logic";

const load = async (): Promise<MinifyFn> => minify as unknown as MinifyFn;
const O: HtmlMinifyOptions = htmlMinifyOptionsFromValues({});

const PAGE = `<!DOCTYPE html>
<html>
  <head>
    <!-- a comment -->
    <style>
      body { color: red; margin: 0px; }
    </style>
    <script>
      function hello() { console.log("hi"); }
    </script>
  </head>
  <body>
    <p class="a  b">  Hello    world  </p>
    <input type="text" disabled="disabled">
  </body>
</html>`;

test("removes comments and collapses whitespace", async () => {
  const r = await minifyHtml("<div>\n  <!-- note -->\n  <p>  Hello   world  </p>\n</div>", O, load);
  assert.equal(r.output, "<div><p>Hello world</p></div>");
  assert.equal(r.error, undefined);
});

test("minifies inline CSS and JavaScript", async () => {
  const r = await minifyHtml(PAGE, O, load);
  assert.ok(r.output.includes("body{color:red;margin:0}"));
  assert.ok(r.output.includes('console.log("hi")'));
  assert.ok(!r.output.includes("a comment"));
  assert.ok(r.output.length < PAGE.length * 0.75);
});

test("options can be switched off", async () => {
  const keep = await minifyHtml("<div><!-- keep --><p>x</p></div>", { ...O, removeComments: false }, load);
  assert.ok(keep.output.includes("<!-- keep -->"));
  const ws = await minifyHtml("<div>\n  <p>x</p>\n</div>", { ...O, collapseWhitespace: false }, load);
  assert.ok(ws.output.includes("\n"));
  const css = await minifyHtml("<style>a { color : red }</style>", { ...O, minifyCss: false }, load);
  assert.ok(css.output.includes("a { color : red }"));
});

test("extra options: boolean attributes, quotes, optional tags", async () => {
  const r = await minifyHtml('<input disabled="disabled" type="text"><ul><li>a</li><li>b</li></ul>', { ...O, collapseBooleanAttributes: true, removeAttributeQuotes: true, removeOptionalTags: true }, load);
  assert.ok(r.output.includes("<input disabled type=text>"));
  assert.ok(r.output.includes("<li>a<li>b"));
});

test("reports size savings", async () => {
  const r = await minifyHtml("<p>   a   </p>\n\n\n<p>   b   </p>", O, load);
  assert.equal(r.stats?.[2].label, "Saved");
});

test("parse errors name the place", async () => {
  const r = await minifyHtml("<div>\n<p>ok</p>\n<a", O, load);
  assert.ok(r.error);
  assert.match(r.error?.message ?? "", /near/);
  assert.equal(r.error?.line, 3);
});

test("option mapping", () => {
  assert.equal(htmlMinifyOptionsFromValues({ removeComments: false }).removeComments, false);
  assert.equal(htmlMinifyOptionsFromValues({}).minifyJs, true);
  assert.equal(htmlMinifyOptionsFromValues({}).removeOptionalTags, false);
});
