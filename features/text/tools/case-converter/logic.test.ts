import { test } from "node:test";
import assert from "node:assert/strict";
import { convertCase, words } from "./logic";

test("splits identifiers into words", () => {
  assert.deepEqual(words("parseHTTPResponse_v2"), ["parse", "http", "response", "v2"]);
  assert.deepEqual(words("hello-world foo"), ["hello", "world", "foo"]);
});

test("code cases", () => {
  assert.equal(convertCase("user first name", "camel"), "userFirstName");
  assert.equal(convertCase("user first name", "pascal"), "UserFirstName");
  assert.equal(convertCase("userFirstName", "snake"), "user_first_name");
  assert.equal(convertCase("userFirstName", "kebab"), "user-first-name");
  assert.equal(convertCase("userFirstName", "constant"), "USER_FIRST_NAME");
});

test("title case keeps small words lowercase in the middle", () => {
  assert.equal(convertCase("the lord of the rings", "title"), "The Lord of the Rings");
});

test("sentence case", () => {
  assert.equal(convertCase("HELLO THERE. how are you? i am fine", "sentence"), "Hello there. How are you? I am fine");
});

test("works line by line for identifiers", () => {
  assert.equal(convertCase("first name\nlast name", "snake"), "first_name\nlast_name");
});
