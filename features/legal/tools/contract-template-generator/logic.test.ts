import { test } from "node:test";
import assert from "node:assert/strict";
import { clauseHeadings, plainText } from "../../_shared/legal-p0-1/builder";
import { DEFAULT_CONTRACT_INPUT, buildContract, saleTotals, type ContractInput } from "./logic";

const party = (name: string, address: string) => ({ name, address, email: "", signer: "", signerTitle: "" });

const base: ContractInput = {
  ...DEFAULT_CONTRACT_INPUT,
  partyA: party("Acme Design LLP", "Pune, India"),
  partyB: party("Beta Retail Pvt Ltd", "Mumbai, India"),
  effectiveDate: "2026-10-05",
  venue: "Mumbai",
};

const numbered = (headings: string[]) => headings.every((h, idx) => h.startsWith(`${idx + 1}. `));

test("service contract names the parties, date and fee in words", () => {
  const doc = buildContract({ ...base, services: "Brand identity design", fee: 50000 });
  assert.equal(doc.title, "Service Contract");
  const text = plainText(doc.blocks);
  assert.ok(text.includes("Acme Design LLP") && text.includes("Beta Retail Pvt Ltd"));
  assert.ok(text.includes("October 5, 2026"));
  assert.ok(text.includes("INR 50,000 (fifty thousand Indian rupees)"));
  assert.ok(text.includes("Brand identity design"));
  assert.ok(text.includes("Goods and Services Tax"));
  assert.ok(numbered(clauseHeadings(doc.blocks)));
});

test("service contract toggles add and remove clauses", () => {
  const on = clauseHeadings(buildContract({ ...base, confidentiality: true }).blocks).join("|");
  const off = clauseHeadings(buildContract({ ...base, confidentiality: false }).blocks).join("|");
  assert.ok(on.includes("Confidentiality") && !off.includes("Confidentiality"));
  const noCap = plainText(buildContract({ ...base, liabilityCap: false }).blocks);
  assert.ok(!noCap.includes("total liability to the other"));
  const interest = plainText(buildContract({ ...base, lateInterest: true }).blocks);
  assert.ok(interest.includes("1.5% per month"));
});

test("hourly and monthly fee types change the payment wording", () => {
  assert.ok(plainText(buildContract({ ...base, feeType: "hourly", fee: 1500 }).blocks).includes("INR 1,500 per hour"));
  assert.ok(plainText(buildContract({ ...base, feeType: "monthly", fee: 25000 }).blocks).includes("INR 25,000 per month"));
});

test("missing details become bracketed blanks", () => {
  const text = plainText(buildContract(DEFAULT_CONTRACT_INPUT).blocks);
  assert.ok(text.includes("[Provider name]") && text.includes("[Client address]") && text.includes("[Effective date]"));
  assert.ok(text.includes("[Fee]"));
});

test("business agreement shares revenue and lists responsibilities", () => {
  const doc = buildContract({
    ...base,
    template: "business",
    purpose: "Co-marketing a meal-kit product",
    dutiesA: "- Supply products\n- Handle fulfillment",
    dutiesB: "Run the ad campaigns",
    shareProfits: true,
    shareA: 60,
    exclusive: true,
  });
  assert.equal(doc.title, "Business Agreement");
  const text = plainText(doc.blocks);
  assert.ok(text.includes("Party A 60% and Party B 40%"));
  assert.ok(text.includes("Supply products") && text.includes("Run the ad campaigns"));
  assert.ok(text.includes("neither Party shall enter into a similar arrangement"));
  assert.ok(numbered(clauseHeadings(doc.blocks)));
});

test("business agreement without sharing says each Party keeps its own revenue", () => {
  const text = plainText(buildContract({ ...base, template: "business" }).blocks);
  assert.ok(text.includes("keep its own revenue"));
  assert.ok(text.includes("[Party A responsibilities]"));
});

test("partnership agreement splits profits and cites the Indian Partnership Act for India", () => {
  const doc = buildContract({ ...base, template: "partnership", firmName: "Acme Brothers", businessNature: "Retail of stationery", place: "Pune", capitalA: 300000, capitalB: 200000, profitA: 60 });
  const text = plainText(doc.blocks);
  assert.equal(doc.title, "Partnership Agreement");
  assert.ok(text.includes("Partner A 60% and Partner B 40%"));
  assert.ok(text.includes("Indian Partnership Act, 1932"));
  assert.ok(text.includes("INR 3,00,000") && text.includes("INR 2,00,000"));
  assert.ok(text.includes("March 31"));
  const us = plainText(buildContract({ ...base, template: "partnership", jurisdiction: "us-delaware" }).blocks);
  assert.ok(!us.includes("Indian Partnership Act") && us.includes("December 31"));
});

test("partnership profit share outside 0-100 is rejected", () => {
  assert.throws(() => buildContract({ ...base, template: "partnership", profitA: 120 }), /between 0% and 100%/);
});

test("sale totals add up", () => {
  assert.deepEqual(saleTotals(100, 500, 30), { total: 50000, advance: 15000, balance: 35000 });
  assert.deepEqual(saleTotals(3, 19.99, 0), { total: 59.97, advance: 0, balance: 59.97 });
  assert.deepEqual(saleTotals(null, 500, 30), { total: null, advance: null, balance: null });
});

test("sale of goods contract shows the price, advance and balance", () => {
  const doc = buildContract({ ...base, template: "sale", goods: "Cotton T-shirts, size M", quantity: 100, unitPrice: 500, advancePct: 30, paymentDays: 15, deliveryPlace: "Warehouse 4, Pune", deliveryDate: "2026-11-15" });
  const text = plainText(doc.blocks);
  assert.equal(doc.title, "Sale of Goods Contract");
  assert.ok(text.includes("INR 50,000 (fifty thousand Indian rupees)"));
  assert.ok(text.includes("30% of the Price (INR 15,000)"));
  assert.ok(text.includes("balance of INR 35,000"));
  assert.ok(text.includes("November 15, 2026"));
  assert.ok(numbered(clauseHeadings(doc.blocks)));
});

test("sale of goods payment wording at 0% and 100% advance", () => {
  assert.ok(plainText(buildContract({ ...base, template: "sale", advancePct: 0 }).blocks).includes("shall pay the Price within"));
  assert.ok(plainText(buildContract({ ...base, template: "sale", advancePct: 100 }).blocks).includes("full Price in advance"));
  assert.throws(() => buildContract({ ...base, template: "sale", advancePct: 140 }), /between 0% and 100%/);
});

test("governing law and dispute method flow through", () => {
  const us = plainText(buildContract({ ...base, jurisdiction: "us-california", venue: "San Francisco, California", disputes: "arbitration" }).blocks);
  assert.ok(us.includes("State of California") && us.includes("American Arbitration Association"));
  assert.ok(us.includes("sales, use and similar transaction taxes"));
});

test("a nature of business that ends with a full stop does not double up", () => {
  const t = plainText(buildContract({ ...base, template: "partnership", businessNature: "Retail of stationery." }).blocks);
  assert.ok(t.includes("is: Retail of stationery. The Firm may") && !t.includes(".."));
});
