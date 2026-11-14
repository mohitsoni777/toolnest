import { test } from "node:test";
import assert from "node:assert/strict";
import { buildTimes, imageSeconds, reportText } from "./logic";

test("image time starts at 12 seconds and falls to 3", () => {
  assert.equal(imageSeconds(0), 0);
  assert.equal(imageSeconds(1), 12);
  assert.equal(imageSeconds(2), 23);
  assert.equal(imageSeconds(10), 12 + 11 + 10 + 9 + 8 + 7 + 6 + 5 + 4 + 3);
  assert.equal(imageSeconds(12), imageSeconds(10) + 6);
});

test("reading time at average speed", () => {
  const t = buildTimes(476, "average", null, 0);
  assert.equal(Math.round(t.readSeconds), 120);
  assert.equal(t.label, "2 min read");
  assert.equal(t.reading.length, 3);
});

test("slow, fast and custom speeds", () => {
  assert.equal(Math.round(buildTimes(300, "slow", null, 0).readSeconds), 120);
  assert.equal(Math.round(buildTimes(300, "fast", null, 0).readSeconds), 60);
  const c = buildTimes(500, "custom", 100, 0);
  assert.equal(Math.round(c.readSeconds), 300);
  assert.equal(c.reading.length, 4);
  assert.equal(c.reading[3].selected, true);
});

test("images add to reading time only", () => {
  const t = buildTimes(238, "average", null, 2);
  assert.equal(Math.round(t.readSeconds), 60 + 23);
  assert.equal(Math.round(t.speakSeconds), 110);
});

test("no words means no time and no label", () => {
  const t = buildTimes(0, "average", null, 3);
  assert.equal(t.readSeconds, 0);
  assert.equal(t.label, "");
  assert.match(reportText(0, t), /Words: 0/);
});

test("short text still reads as 1 min", () => {
  assert.equal(buildTimes(20, "fast", null, 0).label, "1 min read");
});
