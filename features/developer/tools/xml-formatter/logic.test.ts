import { test } from "node:test";
import assert from "node:assert/strict";
import { formatXml, parseXml, printXml, xmlOptionsFromValues, xmlStats, type XmlPrintOptions } from "./logic";

const O: XmlPrintOptions = { indent: 2, selfClose: false, trimText: true, wrapAttributes: false };

function fmt(x: string, o: Partial<XmlPrintOptions> = {}): string {
  const p = parseXml(x);
  assert.ok(p.ok, p.ok ? "" : p.error.message);
  return printXml(p.nodes, { ...O, ...o });
}
function err(x: string) {
  const p = parseXml(x);
  assert.ok(!p.ok);
  return p.error;
}

test("indents nested elements", () => {
  assert.equal(fmt("<a><b><c>1</c></b><d/></a>"), "<a>\n  <b>\n    <c>1</c>\n  </b>\n  <d/>\n</a>");
});

test("keeps declaration, doctype, comments, CDATA and processing instructions", () => {
  const out = fmt('<?xml version="1.0"?><!DOCTYPE a [<!ENTITY x "y">]><!-- top --><a><!-- c --><?pi x?><b><![CDATA[ <raw> ]]></b></a>');
  assert.equal(out, '<?xml version="1.0"?>\n<!DOCTYPE a [<!ENTITY x "y">]>\n<!-- top -->\n<a>\n  <!-- c -->\n  <?pi x?>\n  <b><![CDATA[ <raw> ]]></b>\n</a>');
});

test("attributes keep order and quotes; entities are untouched", () => {
  assert.equal(fmt("<a  z='1'   b=\"x &amp; y\" ><b/></a>"), "<a z='1' b=\"x &amp; y\">\n  <b/>\n</a>");
});

test("mixed content stays inline", () => {
  assert.equal(fmt("<p>Hello <b>world</b>!</p>"), "<p>Hello <b>world</b>!</p>");
  assert.equal(fmt("<doc><p>Hi <i>there</i></p><q>x</q></doc>"), "<doc>\n  <p>Hi <i>there</i></p>\n  <q>x</q>\n</doc>");
});

test("trims or keeps text, self-closes empty elements, tabs", () => {
  assert.equal(fmt("<a>\n   hello  \n</a>"), "<a>hello</a>");
  assert.equal(fmt("<a>  hi </a>", { trimText: false }), "<a>  hi </a>");
  assert.equal(fmt("<a><b></b></a>", { selfClose: true }), "<a>\n  <b/>\n</a>");
  assert.equal(fmt("<a><b></b></a>"), "<a>\n  <b></b>\n</a>");
  assert.equal(fmt("<a><b/></a>", { indent: "tab" }), "<a>\n\t<b/>\n</a>");
});

test("wraps long attribute lists when asked", () => {
  const long = `<a one="${"x".repeat(40)}" two="${"y".repeat(40)}" three="zzz"/>`;
  assert.equal(fmt(long, { wrapAttributes: true }).split("\n").length, 4);
  assert.equal(fmt(long).split("\n").length, 1);
});

test("reports errors with line and column", () => {
  let e = err("<a>\n  <b>\n</a>");
  assert.equal(e.line, 3);
  assert.match(e.message, /Expected <\/b>.*line 2.*found <\/a>/);
  e = err("<a><b></b>");
  assert.match(e.message, /<a> element opened on line 1 is never closed/);
  assert.match(err("<a></a><b/>").message, /Only one root/);
  assert.match(err("text<a/>").message, /outside the root/);
  assert.match(err("<a x=1/>").message, /must be in quotes/);
  assert.match(err("<a x/>").message, /has no value/);
  assert.match(err('<a x="1" x="2"/>').message, /appears twice/);
  assert.match(err("<a>1 & 2</a>").message, /lone "&"/);
  assert.match(err("<a>1 < 2</a>").message, /tag name/);
  assert.match(err("<a><!-- x </a>").message, /comment/);
  assert.match(err("").message, /empty/);
  assert.match(err("</a>").message, /Unexpected closing tag/);
});

test("stats", () => {
  const p = parseXml('<a xmlns:x="u" k="1"><b/><!-- c --><x:c j="2"/></a>');
  assert.ok(p.ok);
  if (p.ok) assert.deepEqual(xmlStats(p.nodes), { elements: 3, attributes: 3, comments: 1, depth: 2, namespaces: ["u"] });
});

test("formatXml returns output, stats and no extra warnings for valid input", async () => {
  const r = await formatXml('<?xml version="1.0"?><note><to>Tove</to></note>', O);
  assert.equal(r.error, undefined);
  assert.equal(r.output, '<?xml version="1.0"?>\n<note>\n  <to>Tove</to>\n</note>');
  assert.equal(r.issues?.length, 0);
  const bad = await formatXml("<a><b></a>", O);
  assert.equal(bad.error?.line, 1);
  assert.ok(bad.snippet);
});

test("option mapping", () => {
  assert.deepEqual(xmlOptionsFromValues({ indent: "4", selfClose: true, trimText: false, wrapAttributes: true }), { indent: 4, selfClose: true, trimText: false, wrapAttributes: true });
  assert.equal(xmlOptionsFromValues({ indent: "tab" }).indent, "tab");
});
