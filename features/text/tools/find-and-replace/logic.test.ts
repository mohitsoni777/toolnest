import { test } from "node:test";
import assert from "node:assert/strict";
import { buildRegex, expandTemplate, findMatches, matchCase, replaceAllMatches, replaceMatch, type FindOptions, type ReplaceOptions } from "./logic";

const f = (find: string, o: Partial<FindOptions> = {}): FindOptions => ({ find, caseSensitive: false, wholeWord: false, regex: false, ...o });
const r = (replacement: string, o: Partial<ReplaceOptions> = {}): ReplaceOptions => ({ replacement, regex: false, preserveCase: false, ...o });
const all = (text: string, find: FindOptions, rep: ReplaceOptions) => replaceAllMatches(text, findMatches(text, buildRegex(find).re), rep);

test("plain search escapes special characters", () => {
  assert.equal(all("a.b a+b axb", f("a.b"), r("X")).text, "X a+b axb");
  assert.equal(all("1+1=2 (ok)", f("(ok)"), r("fine")).text, "1+1=2 fine");
  assert.equal(all("a-b a-b", f("a-b"), r("c")).count, 2);
});

test("case sensitivity", () => {
  assert.equal(findMatches("Cat cat CAT", buildRegex(f("cat")).re).length, 3);
  assert.equal(findMatches("Cat cat CAT", buildRegex(f("cat", { caseSensitive: true })).re).length, 1);
});

test("whole word is Unicode aware", () => {
  assert.equal(all("cat concat cat. cats", f("cat", { wholeWord: true }), r("dog")).text, "dog concat dog. cats");
  assert.equal(all("café cafés", f("café", { wholeWord: true }), r("tea")).text, "tea cafés");
});

test("regex with groups and escapes in the replacement", () => {
  const o = f("(\\w+)@(\\w+)\\.com", { regex: true });
  assert.equal(all("bob@site.com", o, r("$2: $1 ($&)", { regex: true })).text, "site: bob (bob@site.com)");
  assert.equal(all("a,b,c", f(",", { regex: true }), r("\\n", { regex: true })).text, "a\nb\nc");
  assert.equal(all("a b", f("(?<x>a)", { regex: true }), r("[$<x>]$$", { regex: true })).text, "[a]$ b");
  assert.equal(all("a", f("a", { regex: true }), r("$5", { regex: true })).text, "$5");
});

test("plain replacement is literal", () => {
  assert.equal(all("price", f("price"), r("$1 \\n $&")).text, "$1 \\n $&");
});

test("line anchors and zero-length matches", () => {
  assert.equal(all("a\nb", f("^", { regex: true }), r("> ", { regex: true })).text, "> a\nb");
  assert.equal(findMatches("abc", buildRegex(f("x*", { regex: true })).re).length, 4);
});

test("invalid regex gives a readable error", () => {
  const b = buildRegex(f("(unclosed", { regex: true }));
  assert.equal(b.re, null);
  assert.match(b.error ?? "", /not valid/);
  assert.deepEqual(buildRegex(f("")), { re: null });
});

test("lenient escapes still work", () => {
  assert.equal(all("a_b", f("a\\_b", { regex: true }), r("ok")).text, "ok");
});

test("preserve case", () => {
  assert.equal(matchCase("COLOR", "colour"), "COLOUR");
  assert.equal(matchCase("Color", "colour"), "Colour");
  assert.equal(matchCase("color", "Colour"), "Colour");
  assert.equal(all("Color COLOR color", f("color"), r("colour", { preserveCase: true })).text, "Colour COLOUR colour");
});

test("replace one match and report where it ended", () => {
  const text = "a a a";
  const m = findMatches(text, buildRegex(f("a")).re);
  const res = replaceMatch(text, m[1], r("bb"));
  assert.equal(res.text, "a bb a");
  assert.equal(res.end, 4);
});

test("expandTemplate leaves unknown references alone", () => {
  const m = "x".match(/(x)/) as RegExpMatchArray;
  assert.equal(expandTemplate("$1$2$0 \\q", m), "x$2$0 \\q");
});
