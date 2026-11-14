import { test } from "node:test";
import assert from "node:assert/strict";
import { analyzeText, countSyllables, formatTime, graphemes, readability, splitParagraphs, splitSentences, termCounts, tokenizeWords } from "./text-core";

test("tokenizeWords counts words like a word processor", () => {
  assert.deepEqual(tokenizeWords("Hello, world! It's a well-known fact (2026)."), ["Hello", "world", "It's", "a", "well-known", "fact", "2026"]);
  assert.deepEqual(tokenizeWords("a - b — c"), ["a", "b", "c"]);
  assert.equal(tokenizeWords("你好世界").length, 4);
  assert.equal(tokenizeWords("   \n\t ").length, 0);
});

test("splitSentences handles abbreviations, decimals and initials", () => {
  assert.equal(splitSentences("Dr. Smith paid $3.50 for tea. Then he left!").length, 2);
  assert.equal(splitSentences("J. K. Rowling wrote it. Really? Yes.").length, 3);
  assert.equal(splitSentences("We sell pens, etc. and more. Done.").length, 2);
  assert.equal(splitSentences("No ending punctuation here").length, 1);
  assert.equal(splitSentences("").length, 0);
});

test("paragraphs are non-empty lines", () => {
  assert.deepEqual(splitParagraphs("one\n\n  two  \r\nthree\n"), ["one", "two", "three"]);
});

test("graphemes keep emoji sequences together", () => {
  assert.equal(graphemes("a👨‍👩‍👧b").length, 3);
  assert.equal(graphemes("éx").length, 2);
});

test("analyzeText basics", () => {
  const a = analyzeText("The quick brown fox.\nIt jumps!");
  assert.equal(a.words, 6);
  assert.equal(a.sentences.length, 2);
  assert.equal(a.paragraphs, 2);
  assert.equal(a.longestWord, "quick");
  assert.equal(a.shortestWord, "It");
  assert.equal(a.charactersNoSpaces, 25);
});

test("termCounts with and without common words", () => {
  const t = "The cat and the dog. The cat sat.";
  assert.deepEqual(termCounts(t, 1, false)[0], { term: "the", count: 3 });
  assert.deepEqual(termCounts(t, 1, true)[0], { term: "cat", count: 2 });
  assert.deepEqual(termCounts(t, 2, true), [{ term: "cat sat", count: 1 }]);
  assert.deepEqual(termCounts("red fox, red fox, red fox", 2, false)[0], { term: "red fox", count: 3 });
});

test("formatTime", () => {
  assert.equal(formatTime(45), "45 sec");
  assert.equal(formatTime(72), "1 min 12 sec");
  assert.equal(formatTime(120), "2 min");
  assert.equal(formatTime(3900), "1 hr 5 min");
  assert.equal(formatTime(0), "0 sec");
});

test("syllables and readability", () => {
  assert.equal(countSyllables("hello"), 2);
  assert.equal(countSyllables("table"), 2);
  assert.equal(countSyllables("cat"), 1);
  const r = readability(tokenizeWords("The cat sat on the mat."), 1);
  assert.ok(r && r.fleschEase > 90);
  assert.equal(readability([], 0), null);
});
