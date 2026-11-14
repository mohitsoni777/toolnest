import { test } from "node:test";
import assert from "node:assert/strict";
import { capitalizeText, parseKeep, type CapOptions } from "./logic";

const base: CapOptions = { mode: "words", style: "short", skipSmall: false, lower: true, lowerAll: false, keepExisting: true, fixI: true, keep: [] };
const cap = (t: string, o: Partial<CapOptions> = {}) => capitalizeText(t, { ...base, ...o }).text;

test("capitalize each word", () => {
  assert.equal(cap("hello world of the rings"), "Hello World Of The Rings");
  assert.equal(cap("hello wORLD", { keepExisting: false }), "Hello World");
  assert.equal(cap("it's o'clock, don't stop"), "It's O'clock, Don't Stop");
  assert.equal(cap("3d model and 1st place"), "3d Model And 1st Place");
  assert.equal(cap("well-known fact"), "Well-Known Fact");
});

test("skip small words keeps them lowercase except at the start", () => {
  assert.equal(cap("the lord of the rings", { skipSmall: true }), "The Lord of the Rings");
  assert.equal(cap("of mice and men", { skipSmall: true }), "Of Mice and Men");
});

test("existing capitals and exceptions are respected", () => {
  assert.equal(cap("my iPhone and NASA mission"), "My iPhone And NASA Mission");
  assert.equal(cap("THE QUICK FOX"), "The Quick Fox");
  assert.equal(cap("buy on ebay", { keep: ["eBay"] }), "Buy On eBay");
  assert.equal(cap("my iphone", { keepExisting: false, lower: false }), "My Iphone");
});

test("sentences mode", () => {
  assert.equal(cap("hello there. how are you? i am fine! ok", { mode: "sentences", fixI: true }), "Hello there. How are you? I am fine! Ok");
  assert.equal(cap("first line\nsecond line", { mode: "sentences" }), "First line\nSecond line");
  assert.equal(cap('she said, "wow. that works"', { mode: "sentences" }), 'She said, "wow. That works"');
  assert.equal(cap("i think i'm right, i'll say", { mode: "sentences" }), "I think I'm right, I'll say");
  assert.equal(cap("visit John in paris. HE SAID HI", { mode: "sentences" }), "Visit John in paris. HE SAID HI");
  assert.equal(cap("HELLO THERE. HOW ARE YOU", { mode: "sentences", lowerAll: true }), "Hello there. How are you");
});

test("lines mode skips bullets and numbers", () => {
  assert.equal(cap("apple\n- banana\n1. cherry\n  date", { mode: "lines" }), "Apple\n- Banana\n1. Cherry\n  Date");
});

test("title case styles", () => {
  const t = "a walk through the park with my dog";
  assert.equal(cap(t, { mode: "title", style: "short" }), "A Walk Through the Park With My Dog");
  assert.equal(cap(t, { mode: "title", style: "chicago" }), "A Walk through the Park with My Dog");
  assert.equal(cap(t, { mode: "title", style: "basic" }), "A Walk Through the Park With My Dog");
});

test("title case rules for edges, colons and hyphens", () => {
  assert.equal(cap("what are you waiting for", { mode: "title" }), "What Are You Waiting For");
  assert.equal(cap("star wars: a new hope", { mode: "title" }), "Star Wars: A New Hope");
  assert.equal(cap("the state-of-the-art design", { mode: "title" }), "The State-of-the-Art Design");
  assert.equal(cap("the end\nof the line", { mode: "title" }), "The End\nOf the Line");
});

test("counts changed words and handles empty text", () => {
  assert.equal(capitalizeText("Hello world", base).changed, 1);
  assert.equal(capitalizeText("", base).text, "");
  assert.deepEqual(parseKeep("eBay, iPhone ,eBay"), ["eBay", "iPhone"]);
});
