import { test } from "node:test";
import assert from "node:assert/strict";
import { analyse, type FreezeInput } from "./logic";

const base: FreezeInput = { frozenDate: "2026-08-01", today: "2026-11-15", scope: "whole", lien: 12000, balance: 80000, courtOrder: false };

test("90 days passed", () => {
  const r = analyse(base);
  assert.equal(r.daysFrozen, 106);
  assert.equal(r.stage, "ninety-passed");
  assert.equal(r.ninetyOn.toISOString().slice(0, 10), "2026-10-30");
  assert.equal(r.daysLeft, 0);
});

test("still waiting", () => {
  const r = analyse({ ...base, frozenDate: "2026-10-01" });
  assert.equal(r.stage, "waiting");
  assert.equal(r.daysLeft, 45);
});

test("early and court stages", () => {
  assert.equal(analyse({ ...base, frozenDate: "2026-11-12" }).stage, "early");
  assert.equal(analyse({ ...base, courtOrder: true }).stage, "court");
});

test("money that should be free when only the lien is held", () => {
  const r = analyse(base);
  assert.equal(r.shouldBeFree, 68000);
  assert.equal(r.wholeAccountIssue, true);
  assert.equal(analyse({ ...base, lien: 0 }).shouldBeFree, null);
});

test("errors", () => {
  assert.ok(analyse({ ...base, frozenDate: "" }).error);
  assert.ok(analyse({ ...base, frozenDate: "2026-12-01" }).error);
  assert.ok(analyse({ ...base, lien: -5 }).error);
});
