import { test } from "node:test";
import assert from "node:assert/strict";
import { buildStats, countPhrase, frequencyCsv, parseKeywords, statsReportText } from "./logic";

const opts = { ignoreCommon: false, keywords: [] as string[] };

test("sentence statistics", () => {
  const r = buildStats("Short one. This sentence has exactly six words. Hi!", opts);
  assert.equal(r.sentences, 3);
  assert.equal(r.longest?.words, 6);
  assert.equal(r.shortest?.words, 1);
  assert.equal(r.shortest?.text, "Hi!");
  assert.equal(r.avgSentenceWords, 3);
});

test("vocabulary, diversity and single-use words", () => {
  const r = buildStats("a b a c a d", opts);
  assert.equal(r.words, 6);
  assert.equal(r.vocabulary, 4);
  assert.equal(r.singles, 3);
  assert.equal(Math.round(r.diversity * 100), 67);
});

test("lexical density ignores function words", () => {
  const r = buildStats("the cat and the dog", opts);
  assert.equal(r.lexicalDensity, 40);
});

test("word frequency respects the common-word filter", () => {
  const t = "The cat saw the cat. The dog ran.";
  assert.equal(buildStats(t, opts).frequency[0].term, "the");
  const f = buildStats(t, { ...opts, ignoreCommon: true }).frequency;
  assert.deepEqual(f[0], { term: "cat", count: 2, share: 25 });
});

test("tracked keywords count words and phrases", () => {
  const r = buildStats("Red fox, red fox and a blue fox.", { ignoreCommon: false, keywords: ["fox", "red fox", "wolf"] });
  assert.deepEqual(r.keywords.map((k) => k.count), [3, 2, 0]);
  assert.equal(countPhrase(["a", "b", "a", "b"], ["a", "b"]), 2);
  assert.deepEqual(parseKeywords(" fox, wolf ,fox\nbear"), ["fox", "wolf", "bear"]);
});

test("finds words repeated back to back", () => {
  const r = buildStats("We went to the the store and the the shop. Then 11 11.", opts);
  assert.deepEqual(r.repeats.map((x) => [x.word, x.count]), [["the", 2]]);
  assert.match(r.repeats[0].context, /to the the store/);
});

test("readability only for English-like text", () => {
  assert.ok(buildStats("The cat sat on the mat.", opts).readability);
  assert.equal(buildStats("Это простой русский текст.", opts).readability, null);
  assert.equal(buildStats("", opts).readability, null);
});

test("exports", () => {
  const r = buildStats("apple apple pear", opts);
  assert.equal(frequencyCsv(r).split("\r\n")[1], "apple,2,66.67");
  assert.match(statsReportText(r), /Vocabulary size \(unique words\): 2/);
});
