import { test } from "node:test";
import assert from "node:assert/strict";
import { clauseHeadings, plainText } from "../../_shared/legal-p0-1/builder";
import { DEFAULT_EMPLOYMENT_INPUT, buildEmploymentAgreement, payText, policyLabel, type EmploymentInput } from "./logic";

const party = (name: string, address: string) => ({ name, address, email: "", signer: "", signerTitle: "" });

const base: EmploymentInput = {
  ...DEFAULT_EMPLOYMENT_INPUT,
  employer: party("Acme Technologies Pvt Ltd", "Pune, India"),
  employee: party("Rohan Mehta", "Mumbai, India"),
  effectiveDate: "2026-10-05",
  startDate: "2026-11-01",
  jobTitle: "Software Engineer",
  department: "Engineering",
  reportsTo: "Engineering Manager",
  workLocation: "Pune office",
  responsibilities: "- Build and maintain web features\n- Review code",
  salary: 1200000,
  venue: "Pune",
};

const text = (i: EmploymentInput) => plainText(buildEmploymentAgreement(i).blocks);

test("core terms appear: position, salary in words, start date and duties", () => {
  const t = text(base);
  assert.ok(t.includes("Software Engineer in the Engineering department"));
  assert.ok(t.includes("INR 12,00,000 (twelve lakh Indian rupees) per year"));
  assert.ok(t.includes("November 1, 2026"));
  assert.ok(t.includes("Build and maintain web features"));
  assert.ok(t.includes("Rohan Mehta") && t.includes("Acme Technologies Pvt Ltd"));
});

test("clauses are numbered continuously and the title is right", () => {
  const doc = buildEmploymentAgreement({ ...base, nonSolicit: true, nonCompete: true });
  assert.equal(doc.title, "Employment Agreement");
  assert.ok(clauseHeadings(doc.blocks).every((h, idx) => h.startsWith(`${idx + 1}. `)));
});

test("India gets statutory-benefit wording; the US gets at-will and eligibility to work", () => {
  const india = text(base);
  assert.ok(india.includes("gratuity") && india.includes("Provident fund") && !india.includes("at will"));
  const us = text({ ...base, jurisdiction: "us-california", venue: "San Francisco, California", currency: "USD", salary: 120000 });
  assert.ok(us.includes("“at will”") && us.includes("eligible to work in the United States") && !us.includes("gratuity"));
  assert.ok(us.includes("USD 120,000 (one hundred twenty thousand US dollars) per year"));
});

test("fixed-term contracts end on the end date and are not at will", () => {
  const t = text({ ...base, employmentType: "fixed-term", endDate: "2027-10-31", jurisdiction: "us-newyork", venue: "New York" });
  assert.ok(t.includes("ends on October 31, 2027"));
  assert.ok(!t.includes("“at will”"));
});

test("probation can be removed", () => {
  assert.ok(text(base).includes("probation period"));
  assert.ok(!text({ ...base, probationMonths: 0 }).includes("probation period"));
});

test("hourly pay does not add words and part-time hours are shown", () => {
  assert.equal(payText({ salary: 500, payBasis: "hourly", currency: "USD" }), "USD 500 per hour");
  const t = text({ ...base, payBasis: "hourly", salary: 25, currency: "USD", employmentType: "part-time", hoursPerWeek: 20 });
  assert.ok(t.includes("wage of USD 25 per hour") && t.includes("20 hours a week") && t.includes("is part-time"));
});

test("restrictive covenants are optional and carry a legality qualifier", () => {
  assert.ok(!text(base).includes("Restrictions After Employment"));
  const t = text({ ...base, nonSolicit: true, nonCompete: true, nonSolicitMonths: 12, nonCompeteMonths: 6 });
  assert.ok(t.includes("Restrictions After Employment") && t.includes("For 12 months after the employment ends") && t.includes("For 6 months after the employment ends"));
  assert.ok(t.includes("only to the extent they are allowed by the law"));
});

test("policies are listed with region-aware names", () => {
  const t = text({ ...base, policies: ["conduct", "harassment", "remote"] });
  assert.ok(t.includes("Code of conduct and ethics") && t.includes("(POSH)") && t.includes("Remote and hybrid work"));
  assert.equal(policyLabel("harassment", "us"), "Equal opportunity and anti-harassment");
});

test("optional blocks switch off", () => {
  const t = text({ ...base, confidentiality: false, ipAssignment: false, dataProtection: false, exclusive: false, bonus: false });
  assert.ok(!t.includes("Confidentiality") && !t.includes("Intellectual Property") && !t.includes("Personal Data") && !t.includes("shall not take other paid work"));
  const bonus = text({ ...base, bonus: true, bonusText: "Up to 10% of base salary based on performance" });
  assert.ok(bonus.includes("Up to 10% of base salary based on performance"));
});

test("blank form gives bracketed blanks", () => {
  const t = text(DEFAULT_EMPLOYMENT_INPUT);
  assert.ok(t.includes("[Employer name]") && t.includes("[Employee address]") && t.includes("[Job title]") && t.includes("[Salary]") && t.includes("[Start date]"));
});

test("out-of-range hours or probation are rejected", () => {
  assert.throws(() => buildEmploymentAgreement({ ...base, hoursPerWeek: 120 }), /Working hours per week/);
  assert.throws(() => buildEmploymentAgreement({ ...base, probationMonths: 30 }), /Probation period/);
});
