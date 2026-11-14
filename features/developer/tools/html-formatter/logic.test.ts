import { test } from "node:test";
import assert from "node:assert/strict";
import { checkHtml, cleanPrettierMessage, formatHtml, htmlOptionsFromValues, type HtmlFormatOptions } from "./logic";

const O: HtmlFormatOptions = { indent: 2, printWidth: 80, whitespace: "css", embedded: true, attributePerLine: false, bracketSameLine: false };
const msgs = (t: string) => checkHtml(t).issues.map((i) => `${i.severity}@${i.line}:${i.column} ${i.message}`);

test("formats nested HTML, inline CSS and JS", async () => {
  const r = await formatHtml("<div><p>Hello <b>world</b></p><ul><li>One<li>Two</ul><script>function a(){return 1}</script><style>a{color:red}</style></div>", O);
  assert.equal(r.error, undefined);
  assert.equal(
    r.output,
    "<div>\n  <p>Hello <b>world</b></p>\n  <ul>\n    <li>One</li>\n    <li>Two</li>\n  </ul>\n  <script>\n    function a() {\n      return 1;\n    }\n  </script>\n  <style>\n    a {\n      color: red;\n    }\n  </style>\n</div>",
  );
});

test("indent options and embedded formatting off", async () => {
  const r = await formatHtml("<div><style>a{color:red}</style></div>", { ...O, indent: 4, embedded: false });
  assert.equal(r.output, "<div>\n    <style>\n        a{color:red}\n    </style>\n</div>");
  const t = await formatHtml("<ul><li>one</li><li>two</li></ul>", { ...O, indent: "tab" });
  assert.equal(t.output, "<ul>\n\t<li>one</li>\n\t<li>two</li>\n</ul>");
});

test("syntax errors carry line and column", async () => {
  const r = await formatHtml("<div>\n<span>\n</div>", O);
  assert.ok(r.error);
  assert.equal(r.error?.line, 3);
  assert.match(r.error?.message ?? "", /Unexpected closing tag "div"/);
  assert.ok(r.snippet);
});

test("checker finds unclosed, unexpected and duplicate things", () => {
  assert.deepEqual(msgs("<div><span></div>"), ["error@1:6 <span> is not closed before </div>."]);
  assert.match(msgs("<p>a</p></div>")[0], /Unexpected closing tag <\/div>/);
  assert.match(msgs('<div id="a"></div>\n<p id="a"></p>')[0], /warning@2:1 The id "a" is used more than once \(first on line 1\)/);
  assert.match(msgs('<a href="x" href="y">t</a>')[0], /appears twice/);
  assert.match(msgs('<img src="a.png">')[0], /no alt/);
  assert.match(msgs("<center>x</center>")[0], /obsolete/);
  assert.match(msgs("<div>x")[0], /never closed/);
});

test("checker accepts valid pages and optional end tags", () => {
  assert.deepEqual(msgs("<!DOCTYPE html><html lang=en><head><title>x</title><meta charset=utf-8></head><body><ul><li>a<li>b</ul><p>one<p>two<br><img alt='' src=x></body></html>"), []);
  assert.deepEqual(msgs("<script>if (a < b) { x = '</div>' }</script>"), ["error@1:1 <script> is never closed."].slice(1));
});

test("missing doctype is reported as info", () => {
  assert.match(msgs("<html><body></body></html>")[0], /info@1:1 There is no <!DOCTYPE html>/);
});

test("option mapping and message cleaning", () => {
  assert.deepEqual(htmlOptionsFromValues({ indent: "4", printWidth: "120", whitespace: "ignore", embedded: false, attributePerLine: true, bracketSameLine: true }), {
    indent: 4,
    printWidth: 120,
    whitespace: "ignore",
    embedded: false,
    attributePerLine: true,
    bracketSameLine: true,
  });
  assert.equal(cleanPrettierMessage('Unexpected closing tag "div". It may happen. For more info see https://x.y/z (1:12)\n> 1 | x'), 'Unexpected closing tag "div". It may happen.');
});
