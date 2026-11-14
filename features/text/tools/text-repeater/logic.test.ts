import { test } from "node:test";
import assert from "node:assert/strict";
import { MAX_COUNT, repeatText, type RepeatOptions } from "./logic";

const base: RepeatOptions = { count: 3, separator: "\\n", prefix: "", suffix: "", numbering: false, numberPattern: "{n}. ", start: 1, pad: false, trailingSeparator: false };
const rep = (t: string, o: Partial<RepeatOptions> = {}) => repeatText(t, { ...base, ...o });

test("repeats with a separator", () => {
  assert.equal(rep("hi").text, "hi\nhi\nhi");
  assert.equal(rep("hi", { separator: ", " }).text, "hi, hi, hi");
  assert.equal(rep("hi", { separator: "" }).text, "hihihi");
  assert.equal(rep("hi", { separator: "\\n\\n" }).text, "hi\n\nhi\n\nhi");
  assert.equal(rep("hi", { count: 1 }).text, "hi");
});

test("trailing separator", () => {
  assert.equal(rep("a", { count: 2, separator: ";", trailingSeparator: true }).text, "a;a;");
});

test("prefix and suffix wrap every repeat", () => {
  assert.equal(rep("x", { prefix: "<li>", suffix: "</li>", separator: "" }).text, "<li>x</li><li>x</li><li>x</li>");
});

test("numbering", () => {
  assert.equal(rep("item", { numbering: true }).text, "1. item\n2. item\n3. item");
  assert.equal(rep("item", { numbering: true, numberPattern: "#{n} - ", start: 10 }).text, "#10 - item\n#11 - item\n#12 - item");
  assert.equal(rep("item", { numbering: true, numberPattern: ") " }).text, "1) item\n2) item\n3) item");
});

test("{n} placeholder works anywhere and can be zero-padded", () => {
  assert.equal(rep("user{n}@example.com", { count: 3 }).text, "user1@example.com\nuser2@example.com\nuser3@example.com");
  assert.equal(rep("id{n}", { count: 3, start: 8, pad: true, separator: "," }).text, "id08,id09,id10");
  assert.equal(rep("row", { count: 2, prefix: "{n}:", pad: true, start: 99 }).text, "099:row\n100:row");
});

test("validation", () => {
  assert.ok(rep("a", { count: 0 }).error);
  assert.ok(rep("a", { count: Number.NaN }).error);
  assert.ok(rep("a", { count: MAX_COUNT + 1 }).error);
  assert.ok(rep("x".repeat(100_000), { count: 50 }).error);
  assert.equal(rep("", { count: 3 }).text, "\n\n");
});
