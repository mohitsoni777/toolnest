"use client";

import { GeneratorTool, bool, num, numOrNull, str, type FieldDef, type GeneratedDoc, type Values } from "@/components/tool-kit";
import { slugify } from "@/lib/text";
import { currencyField } from "../../_shared/legal-p0-1/fields";
import { JURISDICTION_OPTIONS } from "../../_shared/legal-p0-1/jurisdiction";
import { oneOf } from "../../_shared/legal-p0-1/types";
import { DEFAULT_OFFER_INPUT as D, buildOfferLetter, type OfferInput } from "./logic";

const fields: FieldDef[] = [
  { type: "heading", key: "h-company", label: "Company" },
  { type: "text", key: "companyName", label: "Company name", optional: true, placeholder: "Acme Technologies Pvt Ltd" },
  { type: "text", key: "companyEmail", label: "HR contact email", optional: true, placeholder: "hr@acme.example" },
  { type: "text", key: "companyAddress", label: "Company address", optional: true, width: "full", placeholder: "Baner, Pune 411045, India" },
  { type: "text", key: "signerName", label: "Letter signed by", optional: true, placeholder: "Neha Kulkarni" },
  { type: "text", key: "signerTitle", label: "Signer title", optional: true, placeholder: "HR Manager" },

  { type: "heading", key: "h-candidate", label: "Candidate" },
  { type: "text", key: "candidateName", label: "Candidate name", optional: true, placeholder: "Rohan Mehta" },
  { type: "date", key: "letterDate", label: "Letter date", default: "today", optional: true },
  { type: "text", key: "candidateAddress", label: "Candidate address (optional)", optional: true, width: "full", placeholder: "Andheri, Mumbai" },

  { type: "heading", key: "h-role", label: "Role" },
  { type: "text", key: "jobTitle", label: "Job title", optional: true, placeholder: "Software Engineer" },
  { type: "text", key: "department", label: "Department (optional)", optional: true, placeholder: "Engineering" },
  { type: "text", key: "reportsTo", label: "Reports to", optional: true, placeholder: "Engineering Manager" },
  {
    type: "select",
    key: "employmentType",
    label: "Employment type",
    default: D.employmentType,
    options: [
      { value: "full-time", label: "Full-time" },
      { value: "part-time", label: "Part-time" },
      { value: "fixed-term", label: "Fixed term" },
    ],
  },
  { type: "date", key: "joiningDate", label: "Joining date", optional: true },
  { type: "date", key: "endDate", label: "End date of fixed term", optional: true, showIf: (v) => str(v, "employmentType") === "fixed-term" },
  {
    type: "segmented",
    key: "workMode",
    label: "Where the candidate works",
    default: D.workMode,
    width: "full",
    options: [
      { value: "onsite", label: "On-site" },
      { value: "hybrid", label: "Hybrid" },
      { value: "remote", label: "Remote" },
    ],
  },
  { type: "text", key: "workLocation", label: "Work location", optional: true, width: "full", placeholder: "Pune office" },
  { type: "number", key: "hoursPerWeek", label: "Working hours per week", default: D.hoursPerWeek, min: 1, max: 80, suffix: "hours" },
  { type: "number", key: "probationMonths", label: "Probation period", default: D.probationMonths, min: 0, max: 12, suffix: "months", hint: "0 means no probation." },
  { type: "number", key: "noticeDays", label: "Notice period", default: D.noticeDays, min: 0, max: 180, suffix: "days" },
  { type: "date", key: "acceptBy", label: "Offer valid until", optional: true, hint: "Acceptance deadline." },

  { type: "heading", key: "h-pay", label: "Compensation and benefits" },
  currencyField(),
  {
    type: "segmented",
    key: "payBasis",
    label: "Pay is stated as",
    default: D.payBasis,
    options: [
      { value: "annual", label: "Per year" },
      { value: "monthly", label: "Per month" },
      { value: "hourly", label: "Per hour" },
    ],
  },
  { type: "number", key: "salary", label: "Gross pay amount", default: D.salary, min: 0, optional: true, hint: "Before tax and deductions." },
  {
    type: "select",
    key: "payFrequency",
    label: "Paid",
    default: D.payFrequency,
    options: [
      { value: "monthly", label: "Monthly" },
      { value: "semi-monthly", label: "Twice a month" },
      { value: "biweekly", label: "Every two weeks" },
    ],
  },
  { type: "number", key: "annualLeaveDays", label: "Paid annual leave", default: D.annualLeaveDays, min: 0, max: 60, suffix: "days / year" },
  { type: "toggle", key: "variablePay", label: "Add variable pay or a bonus", default: D.variablePay, width: "full" },
  { type: "text", key: "variableText", label: "Variable pay terms", optional: true, width: "full", placeholder: "Up to 10% of annual salary, based on performance", showIf: (v) => bool(v, "variablePay") },
  { type: "toggle", key: "joiningBonus", label: "Add a joining bonus", default: D.joiningBonus, width: "full" },
  { type: "number", key: "joiningBonusAmount", label: "Joining bonus", default: D.joiningBonusAmount, min: 0, optional: true, showIf: (v) => bool(v, "joiningBonus") },
  { type: "number", key: "joiningBonusRepayMonths", label: "Repay if leaving within", default: D.joiningBonusRepayMonths, min: 0, max: 36, suffix: "months", showIf: (v) => bool(v, "joiningBonus") },
  { type: "text", key: "equityText", label: "Equity or stock options (optional)", optional: true, width: "full", placeholder: "1,000 stock options vesting over four years, subject to the plan" },
  { type: "text", key: "relocationText", label: "Relocation support (optional)", optional: true, width: "full", placeholder: "INR 30,000 relocation allowance" },
  { type: "textarea", key: "benefits", label: "Benefits", rows: 4, optional: true, width: "full", hint: "One per line.", placeholder: "Group health insurance\nLaptop and accessories\nProvident fund" },

  { type: "heading", key: "h-conditions", label: "Conditions and terms" },
  { type: "toggle", key: "verifyDocuments", label: "Offer depends on document verification", default: D.verifyDocuments, width: "full", hint: "For the US this becomes proof of eligibility to work." },
  { type: "toggle", key: "backgroundCheck", label: "Offer depends on a background check", default: D.backgroundCheck, width: "full" },
  { type: "toggle", key: "referenceCheck", label: "Offer depends on satisfactory references", default: D.referenceCheck, width: "full" },
  { type: "toggle", key: "signAgreements", label: "Candidate must sign confidentiality and IP terms", default: D.signAgreements, width: "full" },
  { type: "toggle", key: "agreementToFollow", label: "A detailed employment agreement will follow", default: D.agreementToFollow, width: "full" },
  { type: "select", key: "jurisdiction", label: "Governing law", default: D.jurisdiction, options: JURISDICTION_OPTIONS },
  { type: "text", key: "customLaw", label: "Governing law (other)", optional: true, placeholder: "e.g. Ireland", showIf: (v) => v.jurisdiction === "other" },
];

function toInput(v: Values): OfferInput {
  return {
    companyName: str(v, "companyName").trim(),
    companyAddress: str(v, "companyAddress").trim(),
    companyEmail: str(v, "companyEmail").trim(),
    signerName: str(v, "signerName").trim(),
    signerTitle: str(v, "signerTitle").trim(),
    candidateName: str(v, "candidateName").trim(),
    candidateAddress: str(v, "candidateAddress").trim(),
    letterDate: str(v, "letterDate"),
    jobTitle: str(v, "jobTitle").trim(),
    department: str(v, "department").trim(),
    reportsTo: str(v, "reportsTo").trim(),
    employmentType: oneOf(str(v, "employmentType"), ["full-time", "part-time", "fixed-term"] as const, "full-time"),
    joiningDate: str(v, "joiningDate"),
    endDate: str(v, "endDate"),
    workMode: oneOf(str(v, "workMode"), ["onsite", "hybrid", "remote"] as const, "onsite"),
    workLocation: str(v, "workLocation").trim(),
    hoursPerWeek: num(v, "hoursPerWeek", D.hoursPerWeek),
    probationMonths: num(v, "probationMonths", D.probationMonths),
    noticeDays: num(v, "noticeDays", D.noticeDays),
    currency: str(v, "currency", D.currency),
    payBasis: oneOf(str(v, "payBasis"), ["annual", "monthly", "hourly"] as const, "annual"),
    salary: numOrNull(v, "salary"),
    payFrequency: oneOf(str(v, "payFrequency"), ["monthly", "semi-monthly", "biweekly"] as const, "monthly"),
    variablePay: bool(v, "variablePay"),
    variableText: str(v, "variableText").trim(),
    joiningBonus: bool(v, "joiningBonus"),
    joiningBonusAmount: numOrNull(v, "joiningBonusAmount"),
    joiningBonusRepayMonths: num(v, "joiningBonusRepayMonths", D.joiningBonusRepayMonths),
    equityText: str(v, "equityText"),
    relocationText: str(v, "relocationText"),
    benefits: str(v, "benefits"),
    annualLeaveDays: num(v, "annualLeaveDays", D.annualLeaveDays),
    verifyDocuments: bool(v, "verifyDocuments"),
    backgroundCheck: bool(v, "backgroundCheck"),
    referenceCheck: bool(v, "referenceCheck"),
    signAgreements: bool(v, "signAgreements"),
    agreementToFollow: bool(v, "agreementToFollow"),
    acceptBy: str(v, "acceptBy"),
    jurisdiction: str(v, "jurisdiction", D.jurisdiction),
    customLaw: str(v, "customLaw").trim(),
  };
}

function generate(v: Values): GeneratedDoc {
  return { kind: "document", ...buildOfferLetter(toInput(v)) };
}

export default function OfferLetterGenerator() {
  return (
    <GeneratorTool
      fields={fields}
      generate={generate}
      storageKey="offer-letter-generator"
      filename={(v) => `offer-letter-${slugify(str(v, "candidateName") || "candidate")}`}
      exports={["copy", "doc", "pdf", "txt", "print"]}
      previewTitle="Offer letter preview"
      disclaimer="This template is general information, not legal advice. Hiring rules differ by country and state, including pay disclosure, background checks and at-will employment. Have a qualified lawyer or HR adviser review your offer letter template before you send it."
    />
  );
}
