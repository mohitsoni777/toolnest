import { test } from "node:test";
import assert from "node:assert/strict";
import { computeFolds, highlightLines } from "./highlight";

const flat = (lines: ReturnType<typeof highlightLines>) => lines.map((l) => l.map((t) => `${t.cls ?? "-"}:${t.text}`));

test("json: keys, strings, numbers, keywords", () => {
  const l = flat(highlightLines('{\n  "a": "x",\n  "b": [1, true, null]\n}', "json"));
  assert.equal(l.length, 4);
  assert.ok(l[1].includes('k:"a"'));
  assert.ok(l[1].includes('s:"x"'));
  assert.ok(l[2].includes("n:1") && l[2].includes("b:true") && l[2].includes("b:null"));
});

test("xml: tags, attributes, comments, entities", () => {
  const l = flat(highlightLines('<a id="1">x &amp; y<!-- c\nd --></a>', "xml"));
  assert.ok(l[0].includes("t:a") && l[0].includes("k:id") && l[0].includes('s:"1"') && l[0].includes("e:&amp;"));
  assert.equal(l.length, 2);
  assert.ok(l[1][0].startsWith("c:d -->"));
});

test("css: selectors, properties, values, comments", () => {
  const l = flat(highlightLines("a {\n  color: #fff; /* x */\n  margin: 0 10px;\n}", "css"));
  assert.ok(l[0].includes("t:a"));
  assert.ok(l[1].includes("k:color") && l[1].includes("n:#fff") && l[1].some((t) => t.startsWith("c:")));
  assert.ok(l[2].includes("n:10px"));
});

test("yaml: keys, values, comments", () => {
  const l = flat(highlightLines("a: 1\nb:\n  - x # note\n  - true", "yaml"));
  assert.ok(l[0].includes("k:a") && l[0].includes("n:1"));
  assert.ok(l[2].some((t) => t.startsWith("c:") && t.includes("# note")));
  assert.ok(l[3].includes("b:true"));
});

test("text is preserved in every language", () => {
  const src = '<div class="a">\n  {"x": [1, 2]}\n</div>\na { b: c }\nk: v';
  for (const lang of ["json", "xml", "html", "css", "yaml", "text"] as const) {
    assert.equal(highlightLines(src, lang).map((l) => l.map((t) => t.text).join("")).join("\n"), src);
  }
});

test("folds follow indentation and keep the closing line visible", () => {
  const f = computeFolds(["{", '  "a": {', '    "b": 1', "  },", '  "c": 2', "}"]);
  assert.equal(f.get(0), 4);
  assert.equal(f.get(1), 2);
  assert.equal(f.has(2), false);
});
