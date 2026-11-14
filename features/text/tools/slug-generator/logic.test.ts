import { test } from "node:test";
import assert from "node:assert/strict";
import { slugify, slugifyLines, type SlugOptions } from "./logic";

const base: SlugOptions = { separator: "-", lowercase: true, letters: "ascii", andWord: true, removeStopWords: false, maxLength: null };
const s = (t: string, o: Partial<SlugOptions> = {}) => slugify(t, { ...base, ...o }).slug;

test("basic slug", () => {
  assert.equal(s("Hello World"), "hello-world");
  assert.equal(s("  How to Build a Site in 2026!  "), "how-to-build-a-site-in-2026");
  assert.equal(s("a---b___c   d"), "a-b-c-d");
});

test("accents and special letters become English letters", () => {
  assert.equal(s("Crème Brûlée & Café"), "creme-brulee-and-cafe");
  assert.equal(s("Straße Ærø Łódź"), "strasse-aero-lodz");
});

test("apostrophes vanish without splitting words", () => {
  assert.equal(s("Don't Stop Me Now"), "dont-stop-me-now");
  assert.equal(s("It’s fine"), "its-fine");
});

test("ampersand handling", () => {
  assert.equal(s("Tom & Jerry"), "tom-and-jerry");
  assert.equal(s("Tom & Jerry", { andWord: false }), "tom-jerry");
});

test("custom separators and case", () => {
  assert.equal(s("Hello World", { separator: "_" }), "hello_world");
  assert.equal(s("Hello World", { separator: "." }), "hello.world");
  assert.equal(s("Hello World", { separator: "" }), "helloworld");
  assert.equal(s("Hello World", { separator: "--" }), "hello--world");
  assert.equal(s("Hello World", { lowercase: false }), "Hello-World");
});

test("letter modes", () => {
  assert.equal(s("नमस्ते दुनिया", { letters: "all" }), "नमस्ते-दुनिया");
  assert.equal(s("你好 world", { letters: "all" }), "你好-world");
  assert.deepEqual(slugify("नमस्ते", base), { slug: "", dropped: 4 });
  assert.equal(s("Café Zoë", { letters: "latin" }), "café-zoë");
  assert.deepEqual(slugify("Café Привет", { ...base, letters: "latin" }), { slug: "café", dropped: 6 });
});

test("stop words are removed unless nothing would be left", () => {
  assert.equal(s("The Best of the Rest", { removeStopWords: true }), "best-rest");
  assert.equal(s("The And", { removeStopWords: true }), "the-and");
});

test("maximum length cuts at a word boundary", () => {
  assert.equal(s("the quick brown fox", { maxLength: 12 }), "the-quick");
  assert.equal(s("the quick brown fox", { maxLength: 19 }), "the-quick-brown-fox");
  assert.equal(s("extraordinarily long", { maxLength: 5 }), "extra");
});

test("one slug per line", () => {
  const r = slugifyLines("First Post\n\nSecond Post\n", base);
  assert.deepEqual(r.slugs, ["first-post", "", "second-post"]);
  assert.equal(slugify("", base).slug, "");
});
