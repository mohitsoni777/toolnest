"use client";

import { GeneratorTool, bool, num, numOrNull, str, type FieldDef, type GeneratedDoc, type Values } from "@/components/tool-kit";
import { slugify } from "@/lib/text";
import { currencyField, lawFields, partyFields, readLaw, readParty, signerFields } from "../../_shared/legal-p0-1/fields";
import { oneOf } from "../../_shared/legal-p0-1/types";
import { DEFAULT_EMPLOYMENT_INPUT as D, POLICY_KEYS, buildEmploymentAgreement, type EmploymentInput, type EmploymentType, type PolicyKey } from "./logic";

const TYPES: readonly EmploymentType[] = ["full-time", "part-time", "fixed-term"];
const isFixedTerm = (v: Values) => str(v, "employmentType") === "fixed-term";

const POLICY_FIELDS: { key: PolicyKey; label: string }[] = [
  { key: "conduct", label: "Code of conduct and ethics" },
  { key: "harassment", label: "Equal opportunity and anti-harassment" },
  { key: "it", label: "IT acceptable use and information security" },
  { key: "attendance", label: "Attendance and leave" },
  { key: "remote", label: "Remote and hybrid work" },
  { key: "expenses", label: "Travel and expense reimbursement" },
];

const fields: FieldDef[] = [
  ...partyFields({ prefix: "employer", heading: "Employer", nameLabel: "Company name", namePlaceholder: "Acme Technologies Pvt Ltd" }),
  ...partyFields({ prefix: "employee", heading: "Employee", nameLabel: "Employee name", namePlaceholder: "Rohan Mehta", addressPlaceholder: "Home address" }),
  { type: "date", key: "effectiveDate", label: "Agreement date", default: "today", optional: true },

  { type: "heading", key: "h-position", label: "Position" },
  { type: "text", key: "jobTitle", label: "Job title", optional: true, placeholder: "Software Engineer" },
  { type: "text", key: "department", label: "Department", optional: true, placeholder: "Engineering" },
  { type: "text", key: "reportsTo", label: "Reports to", optional: true, placeholder: "Engineering Manager" },
  {
    type: "select",
    key: "employmentType",
    label: "Employment type",
    default: D.employmentType,
    options: [
      { value: "full-time", label: "Full-time, ongoing" },
      { value: "part-time", label: "Part-time, ongoing" },
      { value: "fixed-term", label: "Fixed term" },
    ],
  },
  { type: "date", key: "startDate", label: "Start date", optional: true },
  { type: "date", key: "endDate", label: "End date of fixed term", optional: true, showIf: isFixedTerm },
  {
    type: "segmented",
    key: "workMode",
    label: "Where the employee works",
    default: D.workMode,
    width: "full",
    options: [
      { value: "onsite", label: "On-site" },
      { value: "hybrid", label: "Hybrid" },
      { value: "remote", label: "Remote" },
    ],
  },
  { type: "text", key: "workLocation", label: "Work location", optional: true, width: "full", placeholder: "Pune office, or the employee's home address for remote work" },
  { type: "number", key: "hoursPerWeek", label: "Working hours per week", default: D.hoursPerWeek, min: 1, max: 80, suffix: "hours" },
  { type: "number", key: "probationMonths", label: "Probation period", default: D.probationMonths, min: 0, max: 12, suffix: "months", hint: "0 means no probation." },
  { type: "number", key: "probationNoticeDays", label: "Notice during probation", default: D.probationNoticeDays, min: 0, max: 90, suffix: "days", showIf: (v) => num(v, "probationMonths", 0) > 0 },
  { type: "textarea", key: "responsibilities", label: "Main responsibilities", rows: 4, optional: true, width: "full", hint: "One per line.", placeholder: "Build and maintain web features\nReview code and mentor juniors" },
  { type: "toggle", key: "exclusive", label: "Employee works only for this employer", default: D.exclusive, width: "full", hint: "Other paid work needs written consent." },

  { type: "heading", key: "h-pay", label: "Pay" },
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
  { type: "toggle", key: "overtimeEligible", label: "Eligible for overtime pay", default: D.overtimeEligible, width: "full", hint: "Off: pay covers all hours needed, except where the law requires overtime." },
  { type: "toggle", key: "bonus", label: "Add a bonus", default: D.bonus, width: "full" },
  { type: "text", key: "bonusText", label: "Bonus terms", optional: true, width: "full", placeholder: "Up to 10% of base salary, based on company and individual performance", showIf: (v) => bool(v, "bonus") },

  { type: "heading", key: "h-benefits", label: "Leave and benefits" },
  { type: "number", key: "annualLeaveDays", label: "Paid annual leave", default: D.annualLeaveDays, min: 0, max: 60, suffix: "days / year" },
  { type: "number", key: "sickLeaveDays", label: "Paid sick leave", default: D.sickLeaveDays, min: 0, max: 60, suffix: "days / year" },
  { type: "toggle", key: "healthInsurance", label: "Health insurance", default: D.healthInsurance },
  { type: "toggle", key: "retirement", label: "Retirement or pension benefits", default: D.retirement },
  { type: "textarea", key: "otherBenefits", label: "Other benefits (optional)", rows: 3, optional: true, width: "full", hint: "One per line.", placeholder: "Laptop and accessories\nInternet allowance" },

  { type: "heading", key: "h-policies", label: "Company policies the employee must follow" },
  ...POLICY_FIELDS.map<FieldDef>((p) => ({ type: "toggle", key: `policy_${p.key}`, label: p.label, default: D.policies.includes(p.key) })),

  { type: "heading", key: "h-terms", label: "Protections and ending employment" },
  { type: "number", key: "noticeDays", label: "Notice period after probation", default: D.noticeDays, min: 0, max: 180, suffix: "days" },
  { type: "toggle", key: "confidentiality", label: "Confidentiality clause", default: D.confidentiality, width: "full" },
  { type: "toggle", key: "ipAssignment", label: "Work created for the employer belongs to the employer", default: D.ipAssignment, width: "full" },
  { type: "toggle", key: "dataProtection", label: "Personal data clause", default: D.dataProtection, width: "full" },
  { type: "toggle", key: "nonSolicit", label: "Non-solicitation of employees and customers", default: D.nonSolicit, width: "full", hint: "Enforceability varies by place. The clause applies only where the law allows." },
  { type: "number", key: "nonSolicitMonths", label: "Non-solicitation period", default: D.nonSolicitMonths, min: 1, max: 36, suffix: "months", showIf: (v) => bool(v, "nonSolicit") },
  { type: "toggle", key: "nonCompete", label: "Non-compete after employment", default: D.nonCompete, width: "full", hint: "Void or heavily restricted in many places, including India and California. Use only if your local law allows it." },
  { type: "number", key: "nonCompeteMonths", label: "Non-compete period", default: D.nonCompeteMonths, min: 1, max: 36, suffix: "months", showIf: (v) => bool(v, "nonCompete") },

  ...lawFields(),
  ...signerFields([{ prefix: "employer", label: "Employer" }]),
];

function toInput(v: Values): EmploymentInput {
  return {
    ...readLaw(v),
    employer: readParty(v, "employer"),
    employee: readParty(v, "employee"),
    effectiveDate: str(v, "effectiveDate"),
    jobTitle: str(v, "jobTitle").trim(),
    department: str(v, "department").trim(),
    reportsTo: str(v, "reportsTo").trim(),
    workLocation: str(v, "workLocation").trim(),
    workMode: oneOf(str(v, "workMode"), ["onsite", "hybrid", "remote"] as const, "onsite"),
    employmentType: oneOf(str(v, "employmentType"), TYPES, "full-time"),
    startDate: str(v, "startDate"),
    endDate: str(v, "endDate"),
    probationMonths: num(v, "probationMonths", D.probationMonths),
    probationNoticeDays: num(v, "probationNoticeDays", D.probationNoticeDays),
    hoursPerWeek: num(v, "hoursPerWeek", D.hoursPerWeek),
    responsibilities: str(v, "responsibilities"),
    exclusive: bool(v, "exclusive"),
    currency: str(v, "currency", D.currency),
    payBasis: oneOf(str(v, "payBasis"), ["annual", "monthly", "hourly"] as const, "annual"),
    salary: numOrNull(v, "salary"),
    payFrequency: oneOf(str(v, "payFrequency"), ["monthly", "semi-monthly", "biweekly"] as const, "monthly"),
    bonus: bool(v, "bonus"),
    bonusText: str(v, "bonusText").trim(),
    overtimeEligible: bool(v, "overtimeEligible"),
    annualLeaveDays: num(v, "annualLeaveDays", D.annualLeaveDays),
    sickLeaveDays: num(v, "sickLeaveDays", D.sickLeaveDays),
    healthInsurance: bool(v, "healthInsurance"),
    retirement: bool(v, "retirement"),
    otherBenefits: str(v, "otherBenefits"),
    policies: POLICY_KEYS.filter((k) => bool(v, `policy_${k}`)),
    confidentiality: bool(v, "confidentiality"),
    ipAssignment: bool(v, "ipAssignment"),
    nonSolicit: bool(v, "nonSolicit"),
    nonSolicitMonths: num(v, "nonSolicitMonths", D.nonSolicitMonths),
    nonCompete: bool(v, "nonCompete"),
    nonCompeteMonths: num(v, "nonCompeteMonths", D.nonCompeteMonths),
    dataProtection: bool(v, "dataProtection"),
    noticeDays: num(v, "noticeDays", D.noticeDays),
  };
}

function generate(v: Values): GeneratedDoc {
  return { kind: "document", ...buildEmploymentAgreement(toInput(v)) };
}

export default function EmploymentAgreementTemplate() {
  return (
    <GeneratorTool
      fields={fields}
      generate={generate}
      storageKey="employment-agreement-template"
      filename={(v) => `employment-agreement-${slugify(str(v, "employee") || "employee")}`}
      exports={["copy", "doc", "pdf", "txt", "print"]}
      disclaimer="This template is general information, not legal advice. Employment law differs widely by country and state, including notice, leave, overtime, probation and non-compete rules. Have a qualified lawyer or HR adviser review the agreement before anyone signs it."
    />
  );
}
