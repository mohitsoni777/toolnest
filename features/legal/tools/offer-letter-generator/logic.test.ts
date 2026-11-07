import { test } from "node:test";
import assert from "node:assert/strict";
import { plainText } from "../../_shared/legal-p0-1/builder";
import { DEFAULT_OFFER_INPUT, buildOfferLetter, firstName, type OfferInput } from "./logic";

const base: OfferInput = {
  ...DEFAULT_OFFER_INPUT,
  companyName: "Acme Technologies Pvt Ltd",
  companyAddress: "Baner, Pune 411045, India",
  companyEmail: "hr@acme.test",
  signerName: "Neha Kulkarni",
  signerTitle: "HR Manager",
  candidateName: "Dr. Rohan Mehta",
  candidateAddress: "Andheri, Mumbai",
  letterDate: "2026-10-05",
  jobTitle: "Software Engineer",
  reportsTo: "Engineering Manager",
  joiningDate: "2026-11-01",
  workLocation: "Pune office",
  salary: 1200000,
  acceptBy: "2026-10-15",
};

const text = (i: OfferInput) => plainText(buildOfferLetter(i).blocks);

test("first name skips honorifics", () => {
  assert.equal(firstName("Dr. Priya Rao"), "Priya");
  assert.equal(firstName("  Mr Rohan   Mehta "), "Rohan");
  assert.equal(firstName("Asha"), "Asha");
  assert.equal(firstName(""), "");
  assert.equal(firstName("Dr"), "Dr");
});

test("letter has the candidate, role, joining date and pay in words", () => {
  const t = text(base);
  assert.ok(t.includes("Dear Rohan,"));
  assert.ok(t.includes("Offer of Employment: Software Engineer"));
  assert.ok(t.includes("Joining date: November 1, 2026"));
  assert.ok(t.includes("INR 12,00,000 (twelve lakh Indian rupees) per year"));
  assert.ok(t.includes("return a copy by October 15, 2026"));
  assert.ok(t.includes("Neha Kulkarni") && t.includes("hr@acme.test"));
});

test("india mentions provident fund; the US uses at-will and work eligibility", () => {
  const india = text(base);
  assert.ok(india.includes("provident fund") && !india.includes("at will"));
  const us = text({ ...base, jurisdiction: "us-texas", currency: "USD", salary: 95000 });
  assert.ok(us.includes("“at will”") && us.includes("eligible to work in the United States") && !us.includes("provident fund"));
  assert.ok(us.includes("USD 95,000 (ninety-five thousand US dollars) per year"));
});

test("fixed-term offers show the end date and not at-will wording", () => {
  const t = text({ ...base, employmentType: "fixed-term", endDate: "2027-04-30", jurisdiction: "us-newyork" });
  assert.ok(t.includes("Fixed term (until April 30, 2027)") && !t.includes("“at will”"));
});

test("optional compensation items appear only when enabled", () => {
  const off = text(base);
  assert.ok(!off.includes("Joining bonus") && !off.includes("Variable pay") && !off.includes("Equity:") && !off.includes("Relocation:"));
  const on = text({ ...base, joiningBonus: true, joiningBonusAmount: 50000, variablePay: true, variableText: "Up to 10% of annual salary", equityText: "1,000 stock options over 4 years", relocationText: "INR 30,000 relocation allowance" });
  assert.ok(on.includes("INR 50,000 (fifty thousand Indian rupees)") && on.includes("within 12 months of joining"));
  assert.ok(on.includes("Up to 10% of annual salary") && on.includes("1,000 stock options") && on.includes("relocation allowance"));
});

test("conditions can be switched off and benefits are listed", () => {
  const none = text({ ...base, verifyDocuments: false, backgroundCheck: false, referenceCheck: false, signAgreements: false, benefits: "Health insurance\nLaptop" });
  assert.ok(!none.includes("Conditions of this offer"));
  assert.ok(none.includes("Health insurance") && none.includes("Laptop"));
  assert.ok(text(base).includes("Conditions of this offer") && text(base).includes("background check"));
});

test("probation and the agreement-to-follow paragraph are optional", () => {
  assert.ok(text(base).includes("probation period") && text(base).includes("employment agreement, which you will be asked to sign"));
  const t = text({ ...base, probationMonths: 0, agreementToFollow: false });
  assert.ok(!t.includes("probation period") && !t.includes("employment agreement, which"));
});

test("blank form gives bracketed blanks", () => {
  const t = text(DEFAULT_OFFER_INPUT);
  assert.ok(t.includes("[Company name]") && t.includes("[Candidate name]") && t.includes("[Job title]") && t.includes("[Joining date]") && t.includes("[Salary]") && t.includes("[Acceptance deadline]"));
});
