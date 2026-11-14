import { test } from "node:test";
import assert from "node:assert/strict";
import { reverseText, type ReverseMode } from "./logic";

const rev = (t: string, mode: ReverseMode, perLine = true, separator = ",") => reverseText(t, { mode, perLine, separator });

test("reverse characters", () => {
  assert.equal(rev("Hello World", "chars").text, "dlroW olleH");
  assert.equal(rev("ab\ncd", "chars", true).text, "ba\ndc");
  assert.equal(rev("ab\ncd", "chars", false).text, "dc\nba");
});

test("characters keep emoji and accents together", () => {
  assert.equal(rev("a👨‍👩‍👧b", "chars").text, "b👨‍👩‍👧a");
  assert.equal(rev("éx", "chars").text, "xé");
});

test("reverse the letters of each word", () => {
  assert.equal(rev("Hello big world", "each-word").text, "olleH gib dlrow");
  assert.equal(rev("one two\nthree", "each-word").text, "eno owt\neerht");
});

test("reverse word order keeps spacing", () => {
  assert.equal(rev("one two  three", "words").text, "three two  one");
  assert.equal(rev("  one two\nthree four", "words", true).text, "  two one\nfour three");
  assert.equal(rev("one two\nthree four", "words", false).text, "four three\ntwo one");
  assert.equal(rev("   ", "words").text, "   ");
});

test("reverse sentence order", () => {
  assert.equal(rev("First one. Second one! Third?", "sentences").text, "Third? Second one! First one.");
  assert.equal(rev("Dr. Smith left. He was tired.", "sentences").text, "He was tired. Dr. Smith left.");
  assert.equal(rev("One. Two.\nThree. Four.", "sentences", true).text, "Two. One.\nFour. Three.");
  assert.equal(rev("Only one", "sentences").text, "Only one");
});

test("reverse paragraph order", () => {
  assert.equal(rev("para one\nline two\n\npara two\n\n\npara three", "paragraphs").text, "para three\n\npara two\n\n\npara one\nline two");
});

test("reverse by a custom separator", () => {
  assert.equal(rev("a, b, c", "custom", true, ", ").text, "c, b, a");
  assert.equal(rev("1|2|3\n4|5", "custom", true, "|").text, "3|2|1\n5|4");
  assert.equal(rev("x\ny\nz", "custom", false, "\\n").text, "z\ny\nx");
  assert.ok(rev("abc", "custom", true, "").error);
});

test("windows line endings and empty text", () => {
  assert.equal(rev("ab\r\ncd", "chars", true).text, "ba\ndc");
  assert.equal(rev("", "chars").text, "");
});
