import { test } from "node:test";
import assert from "node:assert/strict";
import { SCAMS, assess } from "./logic";

const inv = SCAMS.find((s) => s.id === "investment")!;

test("risk levels", () => {
  assert.equal(assess(inv, new Set()).risk, "none");
  assert.equal(assess(inv, new Set(["group"])).risk, "caution");
  assert.equal(assess(inv, new Set(["group", "hurry"])).risk, "likely");
  assert.equal(assess(inv, new Set(["guaranteed"])).risk, "scam");
  assert.equal(assess(inv, new Set(["unknown-id"])).count, 0);
});

test("every type has flags, a severe flag and https links", () => {
  for (const s of SCAMS) {
    assert.ok(s.flags.length >= 3, s.id);
    assert.ok(s.flags.some((f) => f.severe), s.id);
    assert.equal(new Set(s.flags.map((f) => f.id)).size, s.flags.length, `${s.id} duplicate flag ids`);
    for (const l of s.verify) assert.match(l.url, /^https:\/\/[a-z0-9.]+\.(gov\.in|nic\.in|org\.in|com)/);
  }
});
