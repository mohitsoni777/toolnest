import { test } from "node:test";
import assert from "node:assert/strict";
import { clauseHeadings, plainText } from "../../_shared/legal-p0-1/builder";
import { DEFAULT_SERVICE_INPUT, buildServiceAgreement, type ServiceAgreementInput } from "./logic";

const party = (name: string, address: string, email = "") => ({ name, address, email, signer: "", signerTitle: "" });

const base: ServiceAgreementInput = {
  ...DEFAULT_SERVICE_INPUT,
  provider: party("Pixel Works LLP", "Pune, India", "hello@pixelworks.test"),
  client: party("Beta Retail Pvt Ltd", "Mumbai, India", "ops@beta.test"),
  effectiveDate: "2026-10-05",
  serviceTitle: "Website maintenance",
  services: "Hosting, security updates and bug fixes for the Client's website",
  fee: 25000,
  venue: "Pune",
};

const doc = (i: ServiceAgreementInput) => buildServiceAgreement(i);
const text = (i: ServiceAgreementInput) => plainText(doc(i).blocks);
const heads = (i: ServiceAgreementInput) => clauseHeadings(doc(i).blocks).join("|");

test("core clauses are present and numbered continuously", () => {
  const d = doc(base);
  assert.equal(d.title, "Service Agreement");
  const h = clauseHeadings(d.blocks);
  for (const must of ["Definitions", "Services", "Term and Renewal", "Fees and Payment", "Responsibilities of the Provider", "Responsibilities of the Client", "Change Control", "Intellectual Property", "Warranties", "Limitation of Liability", "Termination", "Force Majeure", "Notices", "Governing Law and Disputes", "General"]) {
    assert.ok(h.some((x) => x.endsWith(must)), must);
  }
  assert.ok(h.every((x, idx) => x.startsWith(`${idx + 1}. `)));
});

test("services, deliverables and exclusions are listed", () => {
  const t = text({ ...base, deliverables: "- Monthly report\n- Backups", exclusions: "New feature development" });
  assert.ok(t.includes("known as “Website maintenance”") && t.includes("Hosting, security updates") && t.includes("Monthly report") && t.includes("New feature development"));
  assert.ok(t.includes("Pixel Works LLP") && t.includes("Beta Retail Pvt Ltd") && t.includes("October 5, 2026"));
});

test("monthly, fixed and hourly fee models", () => {
  const monthly = text(base);
  assert.ok(monthly.includes("INR 25,000 per month") && monthly.includes("invoice the Fees monthly in advance") && monthly.includes("fifteen (15) days"));
  const fixed = text({ ...base, feeModel: "fixed", fee: 200000, advancePct: 30 });
  assert.ok(fixed.includes("fixed fee of INR 2,00,000 (two lakh Indian rupees)") && fixed.includes("30% of the Fees (INR 60,000)") && fixed.includes("balance of INR 1,40,000"));
  assert.ok(text({ ...base, feeModel: "fixed", fee: 200000, advancePct: 0 }).includes("invoice the Fees on completion"));
  const hourly = text({ ...base, feeModel: "hourly", hourlyRate: 2500, estimatedHours: 40, monthlyCap: 100000 });
  assert.ok(hourly.includes("INR 2,500 per hour") && hourly.includes("about 40 hours") && hourly.includes("above INR 1,00,000 in a calendar month"));
});

test("payment extras: tax, interest, price increase, suspension, expenses", () => {
  const t = text({ ...base, priceIncreasePct: 5 });
  assert.ok(t.includes("GST") && t.includes("1.5% per month") && t.includes("increase the Fees by up to 5%") && t.includes("may suspend the Services") && t.includes("approved in writing in advance"));
  const off = text({ ...base, lateInterest: 0, suspension: false, expenses: false, priceIncreasePct: 0 });
  assert.ok(!off.includes("interest accrues") && !off.includes("may suspend the Services until") && off.includes("bears its own expenses") && !off.includes("increase the Fees by up to"));
  assert.ok(!text({ ...base, autoRenew: false, priceIncreasePct: 5 }).includes("increase the Fees by up to"));
});

test("term and renewal wording", () => {
  assert.ok(text(base).includes("initial term of 12 months") && text(base).includes("renews automatically for successive periods of 12 months") && text(base).includes("sixty (60) days"));
  assert.ok(text({ ...base, autoRenew: false }).includes("this Agreement ends unless the Parties agree in writing to renew it"));
  assert.ok(text({ ...base, startDate: "2026-11-01" }).includes("starts on November 1, 2026"));
});

test("service levels are optional", () => {
  assert.ok(!heads(base).includes("Service Levels"));
  const t = text({ ...base, serviceLevels: true, responseHours: 4, supportHours: "24 hours a day, every day" });
  assert.ok(t.includes("Service Levels") && t.includes("four (4) hours") && t.includes("24 hours a day, every day"));
});

test("acceptance, representatives, data protection, insurance, non-solicit toggles", () => {
  assert.ok(heads(base).includes("Acceptance and Change Control") && !heads({ ...base, acceptance: false }).includes("Acceptance"));
  assert.ok(!heads(base).includes("Representatives") && heads({ ...base, providerRep: "Asha" }).includes("Representatives") && text({ ...base, providerRep: "Asha" }).includes("[Client representative]"));
  assert.ok(!heads(base).includes("Data Protection") && text({ ...base, dataProtection: true }).includes("personal data breach"));
  assert.ok(text({ ...base, insurance: true, insuranceAmount: 5000000 }).includes("INR 50,00,000") && !heads(base).includes("Insurance"));
  assert.ok(text({ ...base, nonSolicit: true, nonSolicitMonths: 6 }).includes("for 6 months after it ends"));
});

test("ip ownership options", () => {
  assert.ok(text(base).includes("assigns to the Client"));
  assert.ok(text({ ...base, ipOwner: "provider" }).includes("The Provider keeps ownership of the Deliverables"));
});

test("subcontracting, confidentiality, indemnity and cap toggles", () => {
  assert.ok(text(base).includes("shall not subcontract") && text({ ...base, subcontract: true }).includes("may use subcontractors"));
  const off = heads({ ...base, confidentiality: false, indemnity: false });
  assert.ok(!off.includes("Confidentiality") && !off.includes("Indemnification"));
  assert.ok(!text({ ...base, liabilityCap: false }).includes("total liability to the other"));
});

test("notices list each party's email and witness lines are optional", () => {
  const t = text(base);
  assert.ok(t.includes("Pixel Works LLP: hello@pixelworks.test") && t.includes("Beta Retail Pvt Ltd: ops@beta.test"));
  assert.ok(!t.includes("Witness 1") && text({ ...base, witnesses: true }).includes("Witness 1"));
});

test("percentages are validated", () => {
  assert.throws(() => doc({ ...base, feeModel: "fixed", advancePct: 130 }), /between 0% and 100%/);
  assert.throws(() => doc({ ...base, priceIncreasePct: 150 }), /annual price increase/);
});

test("blank form shows bracketed blanks", () => {
  const t = text(DEFAULT_SERVICE_INPUT);
  assert.ok(t.includes("[Provider name]") && t.includes("[Client address]") && t.includes("[Description of the services]") && t.includes("[Monthly fee]"));
});

test("support hours that end with a full stop do not double up", () => {
  const t = text({ ...base, serviceLevels: true, supportHours: "9 a.m. to 6 p.m." });
  assert.ok(t.includes("(the “Support Hours”): 9 a.m. to 6 p.m.\n") || t.includes("(the “Support Hours”): 9 a.m. to 6 p.m. "));
  assert.ok(!t.includes(".."));
});
