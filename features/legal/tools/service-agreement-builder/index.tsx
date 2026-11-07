"use client";

import { GeneratorTool, bool, num, numOrNull, str, type FieldDef, type GeneratedDoc, type Values } from "@/components/tool-kit";
import { slugify } from "@/lib/text";
import { currencyField, lawFields, partyFields, readLaw, readParty, signerFields } from "../../_shared/legal-p0-1/fields";
import { oneOf } from "../../_shared/legal-p0-1/types";
import { DEFAULT_SERVICE_INPUT as D, buildServiceAgreement, type FeeModel, type ServiceAgreementInput } from "./logic";

const MODELS: readonly FeeModel[] = ["fixed", "monthly", "hourly"];
const model = (v: Values): FeeModel => oneOf(str(v, "feeModel"), MODELS, "monthly");
const isModel =
  (m: FeeModel) =>
  (v: Values) =>
    model(v) === m;

const fields: FieldDef[] = [
  ...partyFields({ prefix: "provider", heading: "Service provider", nameLabel: "Provider name", namePlaceholder: "Pixel Works LLP", email: true }),
  ...partyFields({ prefix: "client", heading: "Client", nameLabel: "Client name", namePlaceholder: "Beta Retail Pvt Ltd", email: true }),
  { type: "date", key: "effectiveDate", label: "Agreement date", default: "today", optional: true },

  { type: "heading", key: "h-services", label: "Services" },
  { type: "text", key: "serviceTitle", label: "Service name (optional)", optional: true, width: "full", placeholder: "Website maintenance and support" },
  { type: "textarea", key: "services", label: "Description of the services", rows: 4, optional: true, width: "full", placeholder: "Hosting, security updates, backups and bug fixes for the Client's website." },
  { type: "textarea", key: "deliverables", label: "Deliverables (optional)", rows: 3, optional: true, width: "full", hint: "One per line.", placeholder: "Monthly performance report\nWeekly backups" },
  { type: "textarea", key: "exclusions", label: "Not included (optional)", rows: 3, optional: true, width: "full", hint: "One per line.", placeholder: "New feature development\nContent writing" },
  { type: "toggle", key: "subcontract", label: "Provider may use subcontractors without prior consent", default: D.subcontract, width: "full" },
  { type: "toggle", key: "serviceLevels", label: "Add service levels (support hours and response time)", default: D.serviceLevels, width: "full" },
  { type: "text", key: "supportHours", label: "Support hours", default: D.supportHours, optional: true, width: "full", showIf: (v) => bool(v, "serviceLevels") },
  { type: "number", key: "responseHours", label: "Respond to requests within", default: D.responseHours, min: 1, max: 168, suffix: "hours", showIf: (v) => bool(v, "serviceLevels") },

  { type: "heading", key: "h-term", label: "Term" },
  { type: "date", key: "startDate", label: "Start date", optional: true, hint: "Empty means the agreement date." },
  { type: "number", key: "termMonths", label: "Initial term", default: D.termMonths, min: 1, max: 120, suffix: "months" },
  { type: "toggle", key: "autoRenew", label: "Renew automatically", default: D.autoRenew, width: "full" },
  { type: "number", key: "renewalMonths", label: "Each renewal lasts", default: D.renewalMonths, min: 1, max: 120, suffix: "months", showIf: (v) => bool(v, "autoRenew") },
  { type: "number", key: "renewalNoticeDays", label: "Non-renewal notice", default: D.renewalNoticeDays, min: 1, max: 365, suffix: "days", showIf: (v) => bool(v, "autoRenew") },

  { type: "heading", key: "h-fees", label: "Fees and payment" },
  {
    type: "segmented",
    key: "feeModel",
    label: "Fee model",
    default: D.feeModel,
    width: "full",
    options: [
      { value: "monthly", label: "Monthly fee" },
      { value: "fixed", label: "Fixed project fee" },
      { value: "hourly", label: "Hourly" },
    ],
  },
  currencyField(),
  { type: "number", key: "fee", label: "Fee amount", default: D.fee, min: 0, optional: true, hint: "The monthly fee or the total fixed fee.", showIf: (v) => model(v) !== "hourly" },
  { type: "number", key: "advancePct", label: "Advance on signing", default: D.advancePct, min: 0, max: 100, step: 5, suffix: "%", hint: "0 means no advance.", showIf: isModel("fixed") },
  { type: "number", key: "hourlyRate", label: "Hourly rate", default: D.hourlyRate, min: 0, optional: true, showIf: isModel("hourly") },
  { type: "number", key: "estimatedHours", label: "Estimated hours", default: D.estimatedHours, min: 0, optional: true, showIf: isModel("hourly") },
  { type: "number", key: "monthlyCap", label: "Monthly spending cap (optional)", default: D.monthlyCap, min: 0, optional: true, hint: "Fees above this need the client's approval.", showIf: isModel("hourly") },
  { type: "number", key: "paymentDays", label: "Invoices due within", default: D.paymentDays, min: 1, max: 180, suffix: "days" },
  { type: "number", key: "lateInterest", label: "Late payment interest", default: D.lateInterest, min: 0, max: 10, step: 0.5, suffix: "% / month", hint: "0 means no interest." },
  { type: "number", key: "priceIncreasePct", label: "Annual price increase on renewal", default: D.priceIncreasePct, min: 0, max: 100, step: 0.5, suffix: "%", hint: "0 means none.", showIf: (v) => bool(v, "autoRenew") },
  { type: "toggle", key: "expenses", label: "Client reimburses pre-approved expenses", default: D.expenses, width: "full" },
  { type: "toggle", key: "suspension", label: "Provider may suspend services for non-payment", default: D.suspension, width: "full" },

  { type: "heading", key: "h-resp", label: "Responsibilities" },
  { type: "textarea", key: "providerDuties", label: "Extra provider responsibilities (optional)", rows: 3, optional: true, width: "full", hint: "One per line, added to the standard list." },
  { type: "textarea", key: "clientDuties", label: "Extra client responsibilities (optional)", rows: 3, optional: true, width: "full", hint: "One per line, added to the standard list." },
  { type: "text", key: "providerRep", label: "Provider's representative (optional)", optional: true },
  { type: "text", key: "clientRep", label: "Client's representative (optional)", optional: true },
  { type: "toggle", key: "acceptance", label: "Client reviews and accepts deliverables", default: D.acceptance, width: "full" },
  { type: "number", key: "acceptanceDays", label: "Review period", default: D.acceptanceDays, min: 1, max: 60, suffix: "business days", showIf: (v) => bool(v, "acceptance") },

  { type: "heading", key: "h-protect", label: "Rights and protections" },
  {
    type: "select",
    key: "ipOwner",
    label: "Who owns the deliverables",
    default: D.ipOwner,
    width: "full",
    options: [
      { value: "client", label: "Client, once paid (assignment)" },
      { value: "provider", label: "Provider, with a license to the client" },
    ],
  },
  { type: "toggle", key: "confidentiality", label: "Mutual confidentiality clause", default: D.confidentiality, width: "full" },
  { type: "toggle", key: "dataProtection", label: "Data protection clause (provider handles personal data)", default: D.dataProtection, width: "full" },
  { type: "number", key: "warrantyDays", label: "Deliverable warranty", default: D.warrantyDays, min: 1, max: 730, suffix: "days" },
  { type: "toggle", key: "indemnity", label: "Mutual indemnification for third-party claims", default: D.indemnity, width: "full" },
  { type: "toggle", key: "liabilityCap", label: "Cap liability at 12 months of fees", default: D.liabilityCap, width: "full" },
  { type: "toggle", key: "insurance", label: "Provider keeps professional liability insurance", default: D.insurance, width: "full" },
  { type: "number", key: "insuranceAmount", label: "Minimum cover per claim", default: D.insuranceAmount, min: 0, optional: true, showIf: (v) => bool(v, "insurance") },
  { type: "toggle", key: "nonSolicit", label: "Neither party hires the other's staff", default: D.nonSolicit, width: "full" },
  { type: "number", key: "nonSolicitMonths", label: "Non-solicitation after the term", default: D.nonSolicitMonths, min: 1, max: 36, suffix: "months", showIf: (v) => bool(v, "nonSolicit") },
  { type: "number", key: "noticeDays", label: "Notice to end for convenience", default: D.noticeDays, min: 1, max: 365, suffix: "days" },
  { type: "number", key: "cureDays", label: "Time to fix a breach", default: D.cureDays, min: 1, max: 90, suffix: "days" },
  { type: "toggle", key: "witnesses", label: "Add witness lines", default: D.witnesses, width: "full" },

  ...lawFields(),
  ...signerFields([
    { prefix: "provider", label: "Provider" },
    { prefix: "client", label: "Client" },
  ]),
];

function toInput(v: Values): ServiceAgreementInput {
  return {
    ...readLaw(v),
    provider: readParty(v, "provider"),
    client: readParty(v, "client"),
    effectiveDate: str(v, "effectiveDate"),
    serviceTitle: str(v, "serviceTitle").trim(),
    services: str(v, "services").trim(),
    deliverables: str(v, "deliverables"),
    exclusions: str(v, "exclusions"),
    subcontract: bool(v, "subcontract"),
    serviceLevels: bool(v, "serviceLevels"),
    supportHours: str(v, "supportHours").trim(),
    responseHours: num(v, "responseHours", D.responseHours),
    startDate: str(v, "startDate"),
    termMonths: num(v, "termMonths", D.termMonths),
    autoRenew: bool(v, "autoRenew"),
    renewalMonths: num(v, "renewalMonths", D.renewalMonths),
    renewalNoticeDays: num(v, "renewalNoticeDays", D.renewalNoticeDays),
    currency: str(v, "currency", D.currency),
    feeModel: model(v),
    fee: numOrNull(v, "fee"),
    advancePct: num(v, "advancePct", D.advancePct),
    hourlyRate: numOrNull(v, "hourlyRate"),
    estimatedHours: numOrNull(v, "estimatedHours"),
    monthlyCap: numOrNull(v, "monthlyCap"),
    paymentDays: num(v, "paymentDays", D.paymentDays),
    lateInterest: num(v, "lateInterest", D.lateInterest),
    expenses: bool(v, "expenses"),
    priceIncreasePct: num(v, "priceIncreasePct", D.priceIncreasePct),
    suspension: bool(v, "suspension"),
    providerDuties: str(v, "providerDuties"),
    clientDuties: str(v, "clientDuties"),
    providerRep: str(v, "providerRep").trim(),
    clientRep: str(v, "clientRep").trim(),
    acceptance: bool(v, "acceptance"),
    acceptanceDays: num(v, "acceptanceDays", D.acceptanceDays),
    ipOwner: oneOf(str(v, "ipOwner"), ["client", "provider"] as const, "client"),
    confidentiality: bool(v, "confidentiality"),
    dataProtection: bool(v, "dataProtection"),
    warrantyDays: num(v, "warrantyDays", D.warrantyDays),
    indemnity: bool(v, "indemnity"),
    liabilityCap: bool(v, "liabilityCap"),
    insurance: bool(v, "insurance"),
    insuranceAmount: numOrNull(v, "insuranceAmount"),
    nonSolicit: bool(v, "nonSolicit"),
    nonSolicitMonths: num(v, "nonSolicitMonths", D.nonSolicitMonths),
    noticeDays: num(v, "noticeDays", D.noticeDays),
    cureDays: num(v, "cureDays", D.cureDays),
    witnesses: bool(v, "witnesses"),
  };
}

function generate(v: Values): GeneratedDoc {
  return { kind: "document", ...buildServiceAgreement(toInput(v)) };
}

export default function ServiceAgreementBuilder() {
  return (
    <GeneratorTool
      fields={fields}
      generate={generate}
      storageKey="service-agreement-builder"
      filename={(v) => `service-agreement-${slugify(str(v, "provider") || "provider")}-${slugify(str(v, "client") || "client")}`}
      exports={["copy", "doc", "pdf", "txt", "print"]}
      disclaimer="This template is general information, not legal advice. Commercial, tax and data protection law differs by country and state. Have a qualified lawyer review the agreement before you sign it, especially for large or long-term services."
    />
  );
}
