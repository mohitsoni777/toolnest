import { test } from "node:test";
import assert from "node:assert/strict";
import { addWorkingDays, analyse, liabilityCap, parseDate, workingDaysBetween, type CaseInput } from "./logic";

const base: CaseInput = { type: "upi", youApproved: false, fraudDate: "2026-11-13", today: "2026-11-15", bankReportDate: "", amount: 20000, account: "savings", creditAbove5L: false };

test("working days skip weekends", () => {
  // 13 Nov 2026 is a Friday.
  assert.equal(addWorkingDays(parseDate("2026-11-13")!, 3).toISOString().slice(0, 10), "2026-11-18");
  assert.equal(workingDaysBetween(parseDate("2026-11-13")!, parseDate("2026-11-16")!), 1);
  assert.equal(workingDaysBetween(parseDate("2026-11-13")!, parseDate("2026-11-13")!), 0);
});

test("liability caps", () => {
  assert.equal(liabilityCap("basic"), 5000);
  assert.equal(liabilityCap("savings"), 10000);
  assert.equal(liabilityCap("savings", true), 25000);
  assert.equal(liabilityCap("current"), 25000);
});

test("not reported yet, still inside 3 working days", () => {
  const r = analyse(base);
  assert.equal(r.liability.kind, "pending");
  if (r.liability.kind === "pending") assert.equal(r.liability.daysLeft, 3);
  assert.equal(r.sopNoCourt, true);
});

test("reported within 3 working days gives zero liability and deadlines", () => {
  const r = analyse({ ...base, bankReportDate: "2026-11-16" });
  assert.equal(r.liability.kind, "zero");
  assert.equal(r.shadowCreditBy!.toISOString().slice(0, 10), "2026-11-30");
  assert.equal(r.ombudsmanFrom!.toISOString().slice(0, 10), "2026-12-16");
});

test("reported on working day 5 gives limited liability", () => {
  const r = analyse({ ...base, bankReportDate: "2026-11-20", amount: 50000 });
  assert.deepEqual(r.liability, { kind: "limited", cap: 10000, payable: 10000 });
  assert.equal(r.sopNoCourt, false);
});

test("late report falls to bank policy", () => {
  assert.equal(analyse({ ...base, bankReportDate: "2026-12-01" }).liability.kind, "bank-policy");
});

test("tricked payments are not covered by RBI liability rules", () => {
  assert.equal(analyse({ ...base, youApproved: true }).liability.kind, "not-covered");
  assert.equal(analyse({ ...base, type: "investment" }).liability.kind, "not-covered");
});

test("input errors", () => {
  assert.ok(analyse({ ...base, fraudDate: "" }).error);
  assert.ok(analyse({ ...base, fraudDate: "2026-12-01" }).error);
  assert.ok(analyse({ ...base, amount: 0 }).error);
  assert.ok(analyse({ ...base, bankReportDate: "2026-11-01" }).error);
});
