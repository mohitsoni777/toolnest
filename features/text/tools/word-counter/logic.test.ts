import { test } from "node:test";
import assert from "node:assert/strict";
import { buildReport, keywordsCsv, reportToText } from "./logic";

const opts = { phrase: 1, ignoreCommon: true };

test("counts words, sentences and paragraphs", () => {
  const r = buildReport("The quick brown fox jumps over the lazy dog. The fox is quick!\nSecond paragraph here.", opts);
  assert.equal(r.words, 16);
  assert.equal(r.sentences, 3);
  assert.equal(r.paragraphs, 2);
  assert.equal(r.uniqueWords, 12);
});

test("reading and speaking time use 238 and 130 words per minute", () => {
  const text = Array(238).fill("word").join(" ");
  const r = buildReport(text, opts);
  assert.equal(r.words, 238);
  assert.equal(Math.round(r.readSeconds), 60);
  assert.equal(Math.round(r.speakSeconds), 110);
});

test("keyword density is count divided by total words", () => {
  const r = buildReport("apple banana apple cherry apple date egg fig grape hat", opts);
  assert.deepEqual(r.keywords, [{ term: "apple", count: 3, density: 30 }]);
});

test("two-word phrases", () => {
  const r = buildReport("red fox runs. red fox sleeps. blue fox runs.", { phrase: 2, ignoreCommon: false });
  assert.equal(r.keywords[0].term, "red fox");
  assert.equal(r.keywords[0].count, 2);
});

test("empty text gives zeros", () => {
  const r = buildReport("", opts);
  assert.equal(r.words, 0);
  assert.equal(r.characters, 0);
  assert.equal(r.avgWordLength, 0);
  assert.deepEqual(r.keywords, []);
});

test("report text and csv", () => {
  const r = buildReport("apple apple pear", opts);
  assert.match(reportToText(r), /Words: 3/);
  assert.match(reportToText(r), /1\. apple - 2 times/);
  assert.equal(keywordsCsv(r).split("\r\n")[0], "Keyword,Count,Density %");
});
