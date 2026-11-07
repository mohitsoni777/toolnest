import { test } from "node:test";
import assert from "node:assert/strict";
import { clauseHeadings, plainText } from "../../_shared/legal-p0-1/builder";
import { AGREEMENT_TITLES, DEFAULT_BUSINESS_AGREEMENT_INPUT, ROLES, buildBusinessAgreement, type AgreementType, type BusinessAgreementInput } from "./logic";

const party = (name: string, address: string, email = "") => ({ name, address, email, signer: "", signerTitle: "" });

const base: BusinessAgreementInput = {
  ...DEFAULT_BUSINESS_AGREEMENT_INPUT,
  partyA: party("Acme Foods Pvt Ltd", "Pune, India", "legal@acme.test"),
  partyB: party("Beta Retail LLP", "Mumbai, India", "ops@beta.test"),
  effectiveDate: "2026-10-05",
  objectives: "- Reach new customers\n- Share marketing costs",
  dutiesA: "- Supply product samples",
  dutiesB: "- Run joint campaigns",
  venue: "Mumbai",
};

const types: AgreementType[] = ["collaboration", "referral", "reseller", "supply", "mou"];
const doc = (i: BusinessAgreementInput) => buildBusinessAgreement(i);
const text = (i: BusinessAgreementInput) => plainText(doc(i).blocks);
const heads = (i: BusinessAgreementInput) => clauseHeadings(doc(i).blocks).join("|");

test("every agreement type has a title, defined roles, objectives, responsibilities and continuous numbering", () => {
  for (const type of types) {
    const d = doc({ ...base, type });
    assert.equal(d.title, AGREEMENT_TITLES[type]);
    const t = plainText(d.blocks);
    assert.ok(t.includes("Acme Foods Pvt Ltd") && t.includes("Beta Retail LLP") && t.includes("October 5, 2026"), type);
    assert.ok(t.includes(`(the “${ROLES[type].a}”)`) && t.includes(`(the “${ROLES[type].b}”)`), type);
    assert.ok(t.includes("Reach new customers") && t.includes("Supply product samples") && t.includes("Run joint campaigns"), type);
    const h = clauseHeadings(d.blocks);
    for (const must of ["Background and Objectives", "Responsibilities", "Term", "Notices", "Governing Law and Disputes", "General"]) assert.ok(h.some((x) => x.endsWith(must)), `${type} ${must}`);
    assert.ok(h.every((x, idx) => x.startsWith(`${idx + 1}. `)), type);
  }
});

test("collaboration: governance, revenue share and joint IP", () => {
  const t = text({ ...base, shareRevenue: true, shareA: 60, meetings: "monthly" });
  assert.ok(t.includes("every month") && t.includes("Party A 60% and Party B 40%") && t.includes("within thirty (30) days"));
  assert.ok(text(base).includes("keep its own revenue") && text({ ...base, meetings: "as-needed" }).includes("when either Party reasonably asks"));
  assert.ok(t.includes("created jointly"));
  assert.throws(() => doc({ ...base, shareRevenue: true, shareA: 130 }), /between 0% and 100%/);
  assert.ok(!text({ ...base, liabilityCap: true }).includes("total liability to the other"));
});

test("referral: referral process, commission and survival of earned commission", () => {
  const r = { ...base, type: "referral" as const, commissionPct: 15, commissionMonths: 18, confirmDays: 5 };
  const t = text(r);
  assert.ok(t.includes("commission of 15% of the net revenue") && t.includes("within 18 months after that customer's first purchase") && t.includes("within five (5) days"));
  assert.ok(t.includes("The Referrer has no authority") && t.includes("GST") && t.includes("1.5% per month"));
  assert.ok(t.includes("does not affect commission already earned"));
  assert.ok(text({ ...r, exclusive: true }).includes("shall not refer potential customers") && text(r).includes("may refer customers to others"));
  assert.throws(() => doc({ ...r, commissionPct: 150 }), /commission must be between/);
  assert.ok(text(r).includes("the commission paid or payable"));
});

test("reseller: appointment, discount, minimum purchase, exclusivity and warranty", () => {
  const r = { ...base, type: "reseller" as const, products: "Organic snack boxes", territory: "Maharashtra", discountPct: 25, minAnnualPurchase: 500000, warrantyMonths: 6, paymentDays: 45 };
  const t = text(r);
  assert.ok(t.includes("non-exclusive reseller") && t.includes("Organic snack boxes") && t.includes("Territory: Maharashtra"));
  assert.ok(t.includes("less a discount of 25%") && t.includes("at least INR 5,00,000") && t.includes("forty-five (45) days") && t.includes("free to set its own resale prices"));
  assert.ok(t.includes("for 6 months after delivery") && t.includes("ninety (90) days afterwards"));
  assert.ok(text({ ...r, exclusive: true }).includes("exclusive reseller") && text({ ...r, exclusive: true }).includes("shall not appoint another reseller"));
  assert.ok(!text({ ...r, minAnnualPurchase: null }).includes("at least INR"));
  assert.throws(() => doc({ ...r, discountPct: 120 }), /discount must be between/);
});

test("supply: products, prices, delivery terms, inspection and warranty", () => {
  const s = { ...base, type: "supply" as const, products: "Steel brackets, 40 mm", pricing: "Bracket A: INR 45 per unit", leadDays: 10, minOrder: "500 units per order", inspectionDays: 5, warrantyMonths: 24 };
  const t = text(s);
  assert.ok(t.includes("Steel brackets, 40 mm") && t.includes("Bracket A: INR 45 per unit") && t.includes("Minimum order: 500 units per order."));
  assert.ok(t.includes("within ten (10) days after confirmation") && t.includes("within five (5) days after receiving it") && t.includes("For 24 months after delivery"));
  assert.ok(t.includes("deliver the Products to the Buyer's premises") && text({ ...s, deliveryTerms: "buyer" }).includes("collect the Products"));
  assert.ok(!text({ ...s, minOrder: "" }).includes("Minimum order"));
  assert.ok(t.includes("Title passes to the Buyer"));
});

test("MoU is mostly non-binding and has no commercial boilerplate", () => {
  const m = { ...base, type: "mou" as const, definitiveDays: 60, termMonths: 6 };
  const t = text(m);
  const h = heads(m);
  assert.ok(t.includes("is not legally binding") && t.includes("sixty (60) days") && t.includes("lasts for 6 months"));
  assert.ok(h.includes("Definitive Agreement") && h.includes("Non-Binding Nature") && h.includes("Costs") && h.includes("Confidentiality") && h.includes("Ending this MoU"));
  for (const gone of ["Warranties", "Limitation of Liability", "Indemnification", "Force Majeure", "Intellectual Property", "Compliance", "Data Protection", "Non-Solicitation"]) assert.ok(!h.includes(gone), gone);
  assert.ok(t.includes("signed this MoU") && t.includes("(the “MoU”)"));
  assert.ok(text({ ...m, confidentiality: false }).includes("Confidential Information"), "an MoU keeps its binding confidentiality clause");
});

test("optional protections can be switched on and off", () => {
  const off = heads({ ...base, confidentiality: false, indemnity: false, compliance: false, nonSolicit: false, dataProtection: false });
  assert.ok(!off.includes("Confidentiality") && !off.includes("Indemnification") && !off.includes("Compliance") && !off.includes("Non-Solicitation") && !off.includes("Data Protection"));
  const on = heads({ ...base, confidentiality: true, indemnity: true, compliance: true, nonSolicit: true, dataProtection: true });
  assert.ok(on.includes("Confidentiality") && on.includes("Indemnification") && on.includes("Compliance with Laws") && on.includes("Non-Solicitation") && on.includes("Data Protection"));
  assert.ok(text({ ...base, nonSolicit: true, nonSolicitMonths: 6 }).includes("for 6 months after it ends"));
});

test("term and renewal wording", () => {
  assert.ok(text(base).includes("for 12 months (the “Initial Term”)"));
  assert.ok(text({ ...base, autoRenew: true, renewalMonths: 24, noticeDays: 45 }).includes("renews automatically for successive periods of 24 months") && text({ ...base, autoRenew: true, noticeDays: 45 }).includes("forty-five (45) days"));
  assert.ok(text({ ...base, autoRenew: false }).includes("ends unless the Parties agree in writing to renew it"));
});

test("liability cap and notices", () => {
  const supply = { ...base, type: "supply" as const };
  assert.ok(text(supply).includes("amounts paid or payable for Products"));
  assert.ok(!text({ ...supply, liabilityCap: false }).includes("total liability to the other"));
  const t = text(base);
  assert.ok(t.includes("Acme Foods Pvt Ltd: legal@acme.test") && t.includes("Beta Retail LLP: ops@beta.test"));
});

test("law and witnesses", () => {
  assert.ok(text({ ...base, jurisdiction: "singapore", disputes: "arbitration", venue: "Singapore" }).includes("Singapore International Arbitration Centre"));
  assert.ok(!text(base).includes("Witness 1") && text({ ...base, witnesses: true }).includes("Witness 1"));
});

test("blank form uses bracketed blanks", () => {
  const t = text({ ...DEFAULT_BUSINESS_AGREEMENT_INPUT });
  assert.ok(t.includes("[Party A name]") && t.includes("[Party B address]") && t.includes("[Objectives]") && t.includes("[Party A responsibilities]") && t.includes("[Effective date]"));
  assert.ok(text({ ...DEFAULT_BUSINESS_AGREEMENT_INPUT, type: "reseller" }).includes("[Products]") && text({ ...DEFAULT_BUSINESS_AGREEMENT_INPUT, type: "reseller" }).includes("[Territory]"));
});

test("a minimum order that ends with a full stop does not double up", () => {
  const t = text({ ...base, type: "supply" as const, minOrder: "500 units per order." });
  assert.ok(t.includes("Minimum order: 500 units per order.") && !t.includes("order.."));
});
