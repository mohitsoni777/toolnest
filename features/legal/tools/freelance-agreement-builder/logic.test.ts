import { test } from "node:test";
import assert from "node:assert/strict";
import { clauseHeadings, plainText } from "../../_shared/legal-p0-1/builder";
import { DEFAULT_FREELANCE_INPUT, buildFreelanceAgreement, milestoneTotal, parseMilestones, type FreelanceInput } from "./logic";

const party = (name: string, address: string) => ({ name, address, email: "", signer: "", signerTitle: "" });

const base: FreelanceInput = {
  ...DEFAULT_FREELANCE_INPUT,
  client: party("Beta Retail Pvt Ltd", "Mumbai, India"),
  freelancer: party("Asha Verma", "Pune, India"),
  effectiveDate: "2026-10-05",
  projectTitle: "Brand identity",
  scope: "Design a logo and brand guide",
  deliverables: "- Logo files\n- Brand guide PDF",
  venue: "Mumbai",
  fixedFee: 80000,
  endDate: "2026-11-30",
};

const text = (i: FreelanceInput) => plainText(buildFreelanceAgreement(i).blocks);

test("fixed fee with deposit shows the split and totals in words", () => {
  const t = text(base);
  assert.ok(t.includes("INR 80,000 (eighty thousand Indian rupees)"));
  assert.ok(t.includes("deposit of 50% of the Fee (INR 40,000)"));
  assert.ok(t.includes("balance of INR 40,000"));
  assert.ok(t.includes("November 30, 2026"));
  assert.ok(t.includes("Logo files") && t.includes("Brand guide PDF"));
});

test("clause numbering is continuous and the title is right", () => {
  const doc = buildFreelanceAgreement(base);
  assert.equal(doc.title, "Freelance Agreement");
  assert.ok(clauseHeadings(doc.blocks).every((h, idx) => h.startsWith(`${idx + 1}. `)));
});

test("no deposit means payment on delivery", () => {
  const t = text({ ...base, depositPct: 0 });
  assert.ok(t.includes("shall pay the Fee within fourteen (14) days after the Freelancer delivers"));
  assert.ok(!t.includes("deposit of"));
});

test("hourly model mentions the rate, invoicing and estimate", () => {
  const t = text({ ...base, paymentModel: "hourly", hourlyRate: 1500, estimatedHours: 40, invoiceFrequency: "biweekly", endDate: "" });
  assert.ok(t.includes("INR 1,500 per hour"));
  assert.ok(t.includes("every two weeks"));
  assert.ok(t.includes("about 40 hours"));
  assert.ok(t.includes("continues until the work is complete"));
  assert.ok(!t.includes("cancellation fee"));
});

test("retainer model covers included hours and overage", () => {
  const t = text({ ...base, paymentModel: "retainer", monthlyFee: 30000, hoursIncluded: 20, hourlyRate: 2000 });
  assert.ok(t.includes("monthly retainer of INR 30,000 for up to 20 hours"));
  assert.ok(t.includes("Hours beyond the included hours are charged at INR 2,000 per hour"));
});

test("milestones are parsed and totalled", () => {
  const ms = parseMilestones("Wireframes | 2026-11-01 | 20,000\nFinal design | end of week 6 | INR 60000\n- Handover");
  assert.equal(ms.length, 3);
  assert.deepEqual(ms[0], { description: "Wireframes", due: "2026-11-01", amount: 20000 });
  assert.equal(ms[1].amount, 60000);
  assert.equal(ms[2].amount, null);
  assert.equal(milestoneTotal(ms), null);
  assert.equal(milestoneTotal(ms.slice(0, 2)), 80000);
  assert.equal(milestoneTotal([]), null);
});

test("milestone model lists each milestone with its fee and the total", () => {
  const t = text({ ...base, paymentModel: "milestone", milestones: "Wireframes | 2026-11-01 | 20000\nFinal design | 2026-11-30 | 60000" });
  assert.ok(t.includes("Milestone 1: Wireframes, due November 1, 2026, fee INR 20,000"));
  assert.ok(t.includes("Milestone 2: Final design, due November 30, 2026, fee INR 60,000"));
  assert.ok(t.includes("total fee of INR 80,000 (eighty thousand Indian rupees)"));
});

test("optional clauses can be switched off", () => {
  const off = text({ ...base, confidentiality: false, indemnity: false, liabilityCap: false, lateInterest: 0, expenses: false, killFee: false, portfolio: false, subcontract: true });
  assert.ok(!off.includes("Confidential Information") && !off.includes("Indemnification") && !off.includes("total liability to the other"));
  assert.ok(!off.includes("interest accrues") && !off.includes("cancellation fee"));
  assert.ok(off.includes("bears its own expenses") && off.includes("shall not show the Deliverables") && off.includes("may use subcontractors"));
  const on = text(base);
  assert.ok(on.includes("1.5% per month") && on.includes("cancellation fee of 20%") && on.includes("Indemnification"));
});

test("ip models change the grant", () => {
  assert.ok(text(base).includes("assigns to the Client"));
  assert.ok(text({ ...base, ipModel: "exclusive-license" }).includes("exclusive, perpetual, irrevocable, worldwide license"));
  assert.ok(text({ ...base, ipModel: "license" }).includes("non-exclusive, perpetual, irrevocable, worldwide license"));
});

test("blank form gives bracketed blanks rather than empty text", () => {
  const t = text(DEFAULT_FREELANCE_INPUT);
  assert.ok(t.includes("[Client name]") && t.includes("[Freelancer address]") && t.includes("[Project title]") && t.includes("[Deliverables]") && t.includes("[Fee]"));
});

test("percentages outside 0-100 are rejected", () => {
  assert.throws(() => buildFreelanceAgreement({ ...base, depositPct: 150 }), /deposit must be between/);
  assert.throws(() => buildFreelanceAgreement({ ...base, killFeePct: -5 }), /cancellation fee must be between/);
});

test("tax and law follow the jurisdiction", () => {
  assert.ok(text(base).includes("TDS"));
  const us = text({ ...base, jurisdiction: "us-california", venue: "Los Angeles, California" });
  assert.ok(us.includes("State of California") && us.includes("state and federal courts located in Los Angeles, California") && !us.includes("TDS"));
});
