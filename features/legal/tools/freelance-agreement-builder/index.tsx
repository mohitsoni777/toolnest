"use client";

import { GeneratorTool, bool, num, numOrNull, str, type FieldDef, type GeneratedDoc, type Values } from "@/components/tool-kit";
import { slugify } from "@/lib/text";
import { currencyField, lawFields, partyFields, readLaw, readParty, signerFields } from "../../_shared/legal-p0-1/fields";
import { oneOf } from "../../_shared/legal-p0-1/types";
import { DEFAULT_FREELANCE_INPUT as D, buildFreelanceAgreement, type FreelanceInput, type PaymentModel } from "./logic";

const MODELS: readonly PaymentModel[] = ["fixed", "hourly", "milestone", "retainer"];
const model = (v: Values): PaymentModel => oneOf(str(v, "paymentModel"), MODELS, "fixed");
const isModel =
  (...m: PaymentModel[]) =>
  (v: Values) =>
    m.includes(model(v));

const fields: FieldDef[] = [
  ...partyFields({ prefix: "client", heading: "Client (the person or company paying)", nameLabel: "Client name", namePlaceholder: "Beta Retail Pvt Ltd", email: true }),
  ...partyFields({ prefix: "freelancer", heading: "Freelancer", nameLabel: "Freelancer name", namePlaceholder: "Asha Verma", email: true }),
  { type: "date", key: "effectiveDate", label: "Agreement date", default: "today", optional: true },

  { type: "heading", key: "h-scope", label: "Scope and deliverables" },
  { type: "text", key: "projectTitle", label: "Project title", optional: true, width: "full", placeholder: "Brand identity for Beta Retail" },
  { type: "textarea", key: "scope", label: "Scope of work", rows: 4, optional: true, width: "full", placeholder: "Describe what the freelancer will do, e.g. design a logo, color palette and brand guidelines." },
  { type: "textarea", key: "deliverables", label: "Deliverables", rows: 4, optional: true, width: "full", hint: "One per line.", placeholder: "Logo files (SVG, PNG)\nBrand guidelines PDF" },
  { type: "textarea", key: "outOfScope", label: "Not included (optional)", rows: 3, optional: true, width: "full", hint: "One per line. Helps prevent scope creep.", placeholder: "Packaging design\nPrinting" },

  { type: "heading", key: "h-timeline", label: "Timeline" },
  { type: "date", key: "startDate", label: "Start date", optional: true, hint: "Empty means the agreement date." },
  { type: "date", key: "endDate", label: "Delivery date", optional: true, hint: "Final delivery or expected completion." },
  {
    type: "textarea",
    key: "milestones",
    label: "Milestones (optional)",
    rows: 4,
    optional: true,
    width: "full",
    hint: "One per line: Description | Due date (YYYY-MM-DD) | Amount. The amount is used by the Milestones payment model.",
    placeholder: "Wireframes | 2026-11-01 | 20000\nFinal design | 2026-11-30 | 60000",
  },

  { type: "heading", key: "h-payment", label: "Payment" },
  {
    type: "segmented",
    key: "paymentModel",
    label: "Payment model",
    default: D.paymentModel,
    width: "full",
    options: [
      { value: "fixed", label: "Fixed fee" },
      { value: "hourly", label: "Hourly" },
      { value: "milestone", label: "Milestones" },
      { value: "retainer", label: "Monthly retainer" },
    ],
  },
  currencyField(),
  { type: "number", key: "fixedFee", label: "Total fee", default: D.fixedFee, min: 0, optional: true, showIf: isModel("fixed") },
  { type: "number", key: "depositPct", label: "Deposit on signing", default: D.depositPct, min: 0, max: 100, step: 5, suffix: "%", hint: "0 means no deposit.", showIf: isModel("fixed") },
  { type: "number", key: "hourlyRate", label: "Hourly rate", default: D.hourlyRate, min: 0, optional: true, hint: "For a retainer: the rate for hours beyond those included.", showIf: isModel("hourly", "retainer") },
  { type: "number", key: "estimatedHours", label: "Estimated hours", default: D.estimatedHours, min: 0, optional: true, showIf: isModel("hourly") },
  {
    type: "select",
    key: "invoiceFrequency",
    label: "Invoice",
    default: D.invoiceFrequency,
    options: [
      { value: "weekly", label: "Weekly" },
      { value: "biweekly", label: "Every two weeks" },
      { value: "monthly", label: "Monthly" },
    ],
    showIf: isModel("hourly"),
  },
  { type: "number", key: "monthlyFee", label: "Monthly retainer", default: D.monthlyFee, min: 0, optional: true, showIf: isModel("retainer") },
  { type: "number", key: "hoursIncluded", label: "Hours included each month", default: D.hoursIncluded, min: 0, optional: true, showIf: isModel("retainer") },
  { type: "number", key: "paymentDays", label: "Invoices due within", default: D.paymentDays, min: 1, max: 180, suffix: "days" },
  { type: "number", key: "lateInterest", label: "Late payment interest", default: D.lateInterest, min: 0, max: 10, step: 0.5, suffix: "% / month", hint: "0 means no interest." },
  { type: "toggle", key: "expenses", label: "Client reimburses pre-approved expenses", default: D.expenses, width: "full" },

  { type: "heading", key: "h-changes", label: "Revisions and cancellation" },
  { type: "number", key: "reviewDays", label: "Client review period", default: D.reviewDays, min: 1, max: 60, suffix: "days", hint: "No reply in this time counts as acceptance." },
  { type: "number", key: "revisions", label: "Revision rounds included", default: D.revisions, min: 0, max: 20, showIf: isModel("fixed", "milestone") },
  { type: "number", key: "extraRate", label: "Rate for extra revisions", default: D.extraRate, min: 0, optional: true, suffix: "/ hour", hint: "Empty means the freelancer's standard hourly rate.", showIf: isModel("fixed", "milestone") },
  { type: "number", key: "noticeDays", label: "Notice to end the agreement", default: D.noticeDays, min: 1, max: 90, suffix: "days" },
  { type: "toggle", key: "killFee", label: "Charge a cancellation fee if the client cancels", default: D.killFee, width: "full", showIf: isModel("fixed", "milestone") },
  {
    type: "number",
    key: "killFeePct",
    label: "Cancellation fee",
    default: D.killFeePct,
    min: 0,
    max: 100,
    step: 5,
    suffix: "% of unpaid fee",
    showIf: (v) => isModel("fixed", "milestone")(v) && bool(v, "killFee"),
  },

  { type: "heading", key: "h-rights", label: "Rights and protections" },
  {
    type: "select",
    key: "ipModel",
    label: "Who owns the finished work",
    default: D.ipModel,
    width: "full",
    options: [
      { value: "assign", label: "Client owns it once paid in full (assignment)" },
      { value: "exclusive-license", label: "Freelancer owns it; client gets an exclusive license" },
      { value: "license", label: "Freelancer owns it; client gets a non-exclusive license" },
    ],
  },
  { type: "toggle", key: "portfolio", label: "Freelancer may show the work in a portfolio", default: D.portfolio, width: "full" },
  { type: "toggle", key: "subcontract", label: "Freelancer may use subcontractors", default: D.subcontract, width: "full" },
  { type: "toggle", key: "confidentiality", label: "Add a mutual confidentiality clause", default: D.confidentiality, width: "full" },
  { type: "toggle", key: "indemnity", label: "Add indemnification for third-party claims", default: D.indemnity, width: "full" },
  { type: "toggle", key: "liabilityCap", label: "Cap liability at the fees paid", default: D.liabilityCap, width: "full" },

  ...lawFields(),
  ...signerFields([
    { prefix: "client", label: "Client" },
    { prefix: "freelancer", label: "Freelancer" },
  ]),
];

function toInput(v: Values): FreelanceInput {
  return {
    ...readLaw(v),
    client: readParty(v, "client"),
    freelancer: readParty(v, "freelancer"),
    effectiveDate: str(v, "effectiveDate"),
    projectTitle: str(v, "projectTitle").trim(),
    scope: str(v, "scope").trim(),
    deliverables: str(v, "deliverables"),
    outOfScope: str(v, "outOfScope"),
    startDate: str(v, "startDate"),
    endDate: str(v, "endDate"),
    milestones: str(v, "milestones"),
    paymentModel: model(v),
    currency: str(v, "currency", D.currency),
    fixedFee: numOrNull(v, "fixedFee"),
    depositPct: num(v, "depositPct", D.depositPct),
    hourlyRate: numOrNull(v, "hourlyRate"),
    estimatedHours: numOrNull(v, "estimatedHours"),
    invoiceFrequency: oneOf(str(v, "invoiceFrequency"), ["weekly", "biweekly", "monthly"] as const, "monthly"),
    monthlyFee: numOrNull(v, "monthlyFee"),
    hoursIncluded: numOrNull(v, "hoursIncluded"),
    paymentDays: num(v, "paymentDays", D.paymentDays),
    lateInterest: num(v, "lateInterest", D.lateInterest),
    expenses: bool(v, "expenses"),
    killFee: bool(v, "killFee"),
    killFeePct: num(v, "killFeePct", D.killFeePct),
    revisions: num(v, "revisions", D.revisions),
    extraRate: numOrNull(v, "extraRate"),
    reviewDays: num(v, "reviewDays", D.reviewDays),
    ipModel: oneOf(str(v, "ipModel"), ["assign", "exclusive-license", "license"] as const, "assign"),
    portfolio: bool(v, "portfolio"),
    subcontract: bool(v, "subcontract"),
    confidentiality: bool(v, "confidentiality"),
    indemnity: bool(v, "indemnity"),
    liabilityCap: bool(v, "liabilityCap"),
    noticeDays: num(v, "noticeDays", D.noticeDays),
  };
}

function generate(v: Values): GeneratedDoc {
  return { kind: "document", ...buildFreelanceAgreement(toInput(v)) };
}

export default function FreelanceAgreementBuilder() {
  return (
    <GeneratorTool
      fields={fields}
      generate={generate}
      storageKey="freelance-agreement-builder"
      filename={(v) => `freelance-agreement-${slugify(str(v, "freelancer") || "freelancer")}-${slugify(str(v, "client") || "client")}`}
      exports={["copy", "doc", "pdf", "txt", "print"]}
      disclaimer="This template is general information, not legal advice. Freelance and contractor rules differ by country and state, including tax, worker classification and copyright assignment. Have a qualified lawyer review the agreement before you sign it."
    />
  );
}
