import { test } from "node:test";
import assert from "node:assert/strict";
import { addDays, addMonths, cap, daysBetween, fill, joinList, longDate, money, moneyWithWords, numberToWords, pct, plural, spell, splitLines, trimStop } from "./format";

test("longDate formats ISO dates and leaves a bracketed blank when empty", () => {
  assert.equal(longDate("2026-10-05"), "October 5, 2026");
  assert.equal(longDate("", "Effective date"), "[Effective date]");
  assert.equal(longDate("not-a-date"), "not-a-date");
});

test("fill keeps text and brackets blanks", () => {
  assert.equal(fill("  Acme Ltd ", "Client name"), "Acme Ltd");
  assert.equal(fill("   ", "Client name"), "[Client name]");
  assert.equal(fill(undefined, "City"), "[City]");
});

test("plural, cap, pct and joinList", () => {
  assert.equal(plural(1, "year"), "1 year");
  assert.equal(plural(3, "year"), "3 years");
  assert.equal(cap("the Client"), "The Client");
  assert.equal(pct(12.5), "12.5%");
  assert.equal(pct(50), "50%");
  assert.equal(pct(33.333), "33.33%");
  assert.equal(joinList(["a"]), "a");
  assert.equal(joinList(["a", "b"]), "a and b");
  assert.equal(joinList(["a", "b", "c"]), "a, b, and c");
  assert.equal(joinList(["a", "b", "c"], "or"), "a, b, or c");
});

test("splitLines drops bullets, numbers and blank lines", () => {
  assert.deepEqual(splitLines("- one\n* two\n3. three\n\n  four  \n•five"), ["one", "two", "three", "four", "•five"]);
});

test("numberToWords: international system", () => {
  assert.equal(numberToWords(0), "zero");
  assert.equal(numberToWords(5), "five");
  assert.equal(numberToWords(13), "thirteen");
  assert.equal(numberToWords(21), "twenty-one");
  assert.equal(numberToWords(100), "one hundred");
  assert.equal(numberToWords(1250), "one thousand two hundred fifty");
  assert.equal(numberToWords(100000), "one hundred thousand");
  assert.equal(numberToWords(1_000_000), "one million");
  assert.equal(numberToWords(2_500_000_000), "two billion five hundred million");
  assert.equal(numberToWords(1_000_001), "one million one");
});

test("numberToWords: Indian system uses lakh and crore", () => {
  assert.equal(numberToWords(100000, "indian"), "one lakh");
  assert.equal(numberToWords(1234567, "indian"), "twelve lakh thirty-four thousand five hundred sixty-seven");
  assert.equal(numberToWords(100_000_000, "indian"), "ten crore");
  assert.equal(numberToWords(1_000_000_000, "indian"), "one hundred crore");
  assert.equal(numberToWords(50000, "indian"), "fifty thousand");
});

test("numberToWords rejects fractions and negatives", () => {
  assert.equal(numberToWords(1.5), "");
  assert.equal(numberToWords(-3), "");
});

test("money and moneyWithWords", () => {
  assert.equal(money(500000, "INR"), "INR 5,00,000");
  assert.equal(money(1250.5, "USD"), "USD 1,250.50");
  assert.equal(money(null, "USD", "Fee"), "[Fee]");
  assert.equal(moneyWithWords(500000, "INR"), "INR 5,00,000 (five lakh Indian rupees)");
  assert.equal(moneyWithWords(5000, "USD"), "USD 5,000 (five thousand US dollars)");
  assert.equal(moneyWithWords(1250.5, "USD"), "USD 1,250.50");
  assert.equal(moneyWithWords(Number.NaN, "USD", "Fee"), "[Fee]");
});

test("spell writes time limits the contract way", () => {
  assert.equal(spell(15, "day"), "fifteen (15) days");
  assert.equal(spell(1, "day"), "one (1) day");
  assert.equal(spell(30, "day"), "thirty (30) days");
});

test("addDays and daysBetween", () => {
  assert.equal(addDays("2026-02-27", 3), "2026-03-02");
  assert.equal(addDays("2026-12-31", 1), "2027-01-01");
  assert.equal(addDays("", 1), "");
  assert.equal(daysBetween("2026-10-05", "2026-10-15"), 10);
  assert.equal(daysBetween("2026-10-15", "2026-10-05"), -10);
  assert.ok(Number.isNaN(daysBetween("", "2026-10-05")));
});

test("addMonths keeps the day and clamps to month end", () => {
  assert.equal(addMonths("2026-10-05", 12), "2027-10-05");
  assert.equal(addMonths("2026-01-31", 1), "2026-02-28");
  assert.equal(addMonths("2028-01-31", 1), "2028-02-29");
  assert.equal(addMonths("2026-11-15", 3), "2027-02-15");
  assert.equal(addMonths("2026-03-31", -1), "2026-02-28");
  assert.equal(addMonths("", 6), "");
});

test("trimStop drops trailing sentence punctuation so one full stop can be added", () => {
  assert.equal(trimStop("Monday to Friday."), "Monday to Friday");
  assert.equal(trimStop("9:00 a.m. to 6:00 p.m."), "9:00 a.m. to 6:00 p.m");
  assert.equal(`${trimStop("9:00 a.m. to 6:00 p.m.")}.`, "9:00 a.m. to 6:00 p.m.");
  assert.equal(trimStop("  Pune, India!!  "), "Pune, India");
  assert.equal(trimStop(""), "");
});
