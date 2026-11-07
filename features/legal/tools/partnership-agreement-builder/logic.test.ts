import { test } from "node:test";
import assert from "node:assert/strict";
import { clauseHeadings, plainText } from "../../_shared/legal-p0-1/builder";
import { DEFAULT_PARTNERSHIP_INPUT, buildPartnershipAgreement, profitShares, type Partner, type PartnershipInput } from "./logic";

const partner = (name: string, capital: number | null, share: number | null = null, active = true, duties = ""): Partner => ({ name, address: "Pune, India", capital, share, active, duties });

const base: PartnershipInput = {
  ...DEFAULT_PARTNERSHIP_INPUT,
  firmName: "Acme Brothers",
  businessNature: "Retail of stationery and office supplies",
  principalPlace: "FC Road, Pune",
  effectiveDate: "2026-10-05",
  partners: [partner("Rohan Mehta", 300000, null, true, "- Run daily operations\n- Manage staff"), partner("Asha Verma", 200000, null, true, "Handle accounts and tax filings"), partner("Vikram Rao", 100000, null, false)],
  venue: "Pune",
};

const text = (i: PartnershipInput) => plainText(buildPartnershipAgreement(i).blocks);

test("profit shares: equal, by capital and custom", () => {
  assert.deepEqual(profitShares(base.partners, "equal"), [33.33, 33.33, 33.33]);
  assert.deepEqual(profitShares(base.partners, "capital"), [50, 33.33, 16.67]);
  const custom = [partner("A", null, 50), partner("B", null, 30), partner("C", null, 20)];
  assert.deepEqual(profitShares(custom, "custom"), [50, 30, 20]);
});

test("custom shares must total 100 and capital shares need capital", () => {
  assert.throws(() => profitShares([partner("A", null, 50), partner("B", null, 40)], "custom"), /add up to 90%/);
  assert.throws(() => profitShares([partner("A", null, 50), partner("B", null, null)], "custom"), /profit share for every partner/);
  assert.throws(() => profitShares([partner("A", 100), partner("B", null)], "capital"), /every partner's capital/);
  assert.throws(() => profitShares([partner("A", 0), partner("B", 0)], "capital"), /above zero/);
  assert.throws(() => profitShares([partner("A", 100)], "equal"), /at least two partners/);
});

test("India produces a Partnership Deed that cites the Indian Partnership Act", () => {
  const doc = buildPartnershipAgreement(base);
  assert.equal(doc.title, "Partnership Deed");
  const t = plainText(doc.blocks);
  assert.ok(t.includes("Indian Partnership Act, 1932") && t.includes("Registrar of Firms") && t.includes("March 31"));
  assert.ok(clauseHeadings(doc.blocks).every((h, idx) => h.startsWith(`${idx + 1}. `)));
});

test("other jurisdictions produce a Partnership Agreement under the local partnership law", () => {
  const doc = buildPartnershipAgreement({ ...base, jurisdiction: "us-delaware", venue: "Wilmington, Delaware", currency: "USD", disputes: "courts" });
  assert.equal(doc.title, "Partnership Agreement");
  const t = plainText(doc.blocks);
  assert.ok(!t.includes("Indian Partnership Act") && t.includes("general partnership") && t.includes("State of Delaware") && t.includes("December 31"));
});

test("partners, capital, roles and shares are listed", () => {
  const t = text({ ...base, profitMethod: "capital" });
  assert.ok(t.includes("Partner 1: Rohan Mehta. Capital: INR 3,00,000. Active partner."));
  assert.ok(t.includes("Partner 3: Vikram Rao. Capital: INR 1,00,000. Silent partner."));
  assert.ok(t.includes("total initial capital of the Firm is INR 6,00,000"));
  assert.ok(t.includes("Partner 1 (Rohan Mehta): 50%") && t.includes("Partner 3 (Vikram Rao): 16.67%"));
  assert.ok(t.includes("in proportion to the capital each Partner contributed"));
});

test("responsibilities are listed per partner, with a default for silent partners", () => {
  const t = text(base);
  assert.ok(t.includes("Run daily operations") && t.includes("Manage staff") && t.includes("Handle accounts and tax filings"));
  assert.ok(t.includes("Contributes capital; takes no part in day-to-day management"));
  const blank = text({ ...base, partners: [partner("A", 1), partner("B", 1)] });
  assert.ok(blank.includes("[Partner 1 responsibilities]"));
});

test("interest, remuneration and spending limit are optional", () => {
  const off = text(base);
  assert.ok(off.includes("Capital contributions do not earn interest") && !off.includes("monthly remuneration") && !off.includes("also needs the written consent"));
  const on = text({ ...base, interestOnCapital: 12, remunerationMonthly: 25000, spendingLimit: 100000 });
  assert.ok(on.includes("12% per year") && on.includes("monthly remuneration of INR 25,000") && on.includes("above INR 1,00,000"));
});

test("decision rule, banking and fiscal year follow the inputs", () => {
  const t = text({ ...base, decisionRule: "unanimous", bankSigning: "all", fiscalYearEnd: "jun-30" });
  assert.ok(t.includes("require the agreement of all Partners who take part in management"));
  assert.ok(t.includes("signed by all Partners") && t.includes("June 30"));
  assert.ok(text({ ...base, decisionRule: "majority" }).includes("a majority of the Partners"));
});

test("exit valuation and payout terms", () => {
  assert.ok(text(base).includes("capital plus their share of undistributed profits"));
  assert.ok(text({ ...base, exitValuation: "market" }).includes("independent chartered accountant or valuer"));
  assert.ok(text({ ...base, exitValuation: "agreed" }).includes("the amount the Partners agree in writing"));
  assert.ok(text({ ...base, payoutMonths: 6 }).includes("six (6) equal monthly installments"));
  assert.ok(text({ ...base, payoutMonths: 1 }).includes("one payment"));
  assert.ok(text({ ...base, noticeDays: 60 }).includes("sixty (60) days"));
});

test("death clause and optional covenants", () => {
  assert.ok(text(base).includes("the partnership does not end"));
  assert.ok(text({ ...base, continueOnDeath: false }).includes("the partnership ends on that date"));
  assert.ok(!text(base).includes("Restrictions After Exit"));
  assert.ok(text({ ...base, postExitRestriction: true, postExitMonths: 18 }).includes("For 18 months after leaving the Firm"));
  assert.ok(!text({ ...base, confidentiality: false }).includes("Confidential Information"));
});

test("witness lines and fixed term are optional", () => {
  assert.ok(text(base).includes("Witness 1") && !text({ ...base, witnesses: false }).includes("Witness 1"));
  assert.ok(text({ ...base, fixedTermYears: 5 }).includes("continues for 5 years"));
  assert.ok(text(base).includes("continues until it is ended under this Agreement"));
});

test("blank form uses bracketed blanks", () => {
  const t = text(DEFAULT_PARTNERSHIP_INPUT);
  assert.ok(t.includes("[Firm name]") && t.includes("[Partner 1 name]") && t.includes("[Partner 2 address]") && t.includes("[Nature of business]"));
});
