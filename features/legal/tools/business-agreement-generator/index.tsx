"use client";

import { GeneratorTool, bool, num, numOrNull, str, type FieldDef, type GeneratedDoc, type Values } from "@/components/tool-kit";
import { slugify } from "@/lib/text";
import { currencyField, lawFields, partyFields, readLaw, readParty, signerFields } from "../../_shared/legal-p0-1/fields";
import { oneOf } from "../../_shared/legal-p0-1/types";
import { AGREEMENT_TITLES, DEFAULT_BUSINESS_AGREEMENT_INPUT as D, buildBusinessAgreement, type AgreementType, type BusinessAgreementInput } from "./logic";

const TYPES = Object.keys(AGREEMENT_TITLES) as AgreementType[];
const typeOf = (v: Values): AgreementType => oneOf(str(v, "type"), TYPES, "collaboration");
const is =
  (...t: AgreementType[]) =>
  (v: Values) =>
    t.includes(typeOf(v));
const not =
  (...t: AgreementType[]) =>
  (v: Values) =>
    !t.includes(typeOf(v));

const fields: FieldDef[] = [
  {
    type: "select",
    key: "type",
    label: "Type of business agreement",
    default: D.type,
    width: "full",
    options: [
      { value: "collaboration", label: "Business collaboration or partnership" },
      { value: "referral", label: "Referral and commission" },
      { value: "reseller", label: "Reseller or distribution" },
      { value: "supply", label: "Supply of products" },
      { value: "mou", label: "Memorandum of understanding (non-binding)" },
    ],
  },
  ...partyFields({
    prefix: "partyA",
    heading: "First party",
    nameLabel: "Name",
    namePlaceholder: "Acme Foods Pvt Ltd",
    email: true,
    nameHint: "Collaboration and MoU: Party A. Referral: the referrer. Reseller and supply: the supplier.",
  }),
  ...partyFields({
    prefix: "partyB",
    heading: "Second party",
    nameLabel: "Name",
    namePlaceholder: "Beta Retail LLP",
    email: true,
    nameHint: "Collaboration and MoU: Party B. Referral: the company paying commission. Reseller: the reseller. Supply: the buyer.",
  }),
  { type: "date", key: "effectiveDate", label: "Agreement date", default: "today", optional: true },

  { type: "heading", key: "h-objectives", label: "Objectives and responsibilities" },
  { type: "textarea", key: "objectives", label: "Objectives", rows: 4, optional: true, width: "full", hint: "One per line.", placeholder: "Reach new customers in western India\nShare marketing costs" },
  { type: "textarea", key: "dutiesA", label: "First party responsibilities", rows: 4, optional: true, hint: "One per line.", placeholder: "Supply product samples\nProvide training" },
  { type: "textarea", key: "dutiesB", label: "Second party responsibilities", rows: 4, optional: true, hint: "One per line.", placeholder: "Run joint campaigns\nHandle customer enquiries" },

  { type: "heading", key: "h-term", label: "Term" },
  { type: "number", key: "termMonths", label: "Term", default: D.termMonths, min: 1, max: 120, suffix: "months" },
  { type: "toggle", key: "autoRenew", label: "Renew automatically", default: D.autoRenew, width: "full", showIf: not("mou") },
  { type: "number", key: "renewalMonths", label: "Each renewal lasts", default: D.renewalMonths, min: 1, max: 120, suffix: "months", showIf: (v) => not("mou")(v) && bool(v, "autoRenew") },
  { type: "number", key: "definitiveDays", label: "Sign a definitive agreement within", default: D.definitiveDays, min: 1, max: 365, suffix: "days", showIf: is("mou") },

  // Collaboration
  { type: "heading", key: "h-collab", label: "Collaboration terms", showIf: is("collaboration") },
  {
    type: "select",
    key: "meetings",
    label: "Review meetings",
    default: D.meetings,
    options: [
      { value: "monthly", label: "Every month" },
      { value: "quarterly", label: "Every quarter" },
      { value: "as-needed", label: "When either side asks" },
    ],
    showIf: is("collaboration"),
  },
  { type: "toggle", key: "shareRevenue", label: "Share revenue between the parties", default: D.shareRevenue, width: "full", showIf: is("collaboration") },
  { type: "number", key: "shareA", label: "First party share of revenue", default: D.shareA, min: 0, max: 100, step: 0.5, suffix: "%", hint: "The second party receives the rest.", showIf: (v) => is("collaboration")(v) && bool(v, "shareRevenue") },

  // Referral
  { type: "heading", key: "h-referral", label: "Referral terms", showIf: is("referral") },
  { type: "number", key: "commissionPct", label: "Commission", default: D.commissionPct, min: 0, max: 100, step: 0.5, suffix: "% of net revenue", showIf: is("referral") },
  { type: "number", key: "commissionMonths", label: "Commission paid for", default: D.commissionMonths, min: 1, max: 120, suffix: "months", hint: "After the customer's first purchase.", showIf: is("referral") },
  { type: "number", key: "confirmDays", label: "Company confirms a referral within", default: D.confirmDays, min: 1, max: 60, suffix: "days", showIf: is("referral") },

  // Reseller and supply
  { type: "heading", key: "h-products", label: "Products and prices", showIf: is("reseller", "supply") },
  { type: "textarea", key: "products", label: "Products", rows: 3, optional: true, width: "full", placeholder: "Organic snack boxes, 12-pack", showIf: is("reseller", "supply") },
  { type: "text", key: "territory", label: "Territory", optional: true, width: "full", placeholder: "Maharashtra, India", showIf: is("reseller") },
  { type: "number", key: "discountPct", label: "Reseller discount off list price", default: D.discountPct, min: 0, max: 100, step: 0.5, suffix: "%", showIf: is("reseller") },
  currencyField({ showIf: is("reseller") }),
  { type: "number", key: "minAnnualPurchase", label: "Minimum purchase each year (optional)", default: D.minAnnualPurchase, min: 0, optional: true, showIf: is("reseller") },
  { type: "textarea", key: "pricing", label: "Prices", rows: 3, optional: true, width: "full", placeholder: "Bracket A: INR 45 per unit\nBracket B: INR 60 per unit", showIf: is("supply") },
  { type: "text", key: "minOrder", label: "Minimum order (optional)", optional: true, width: "full", placeholder: "500 units per order", showIf: is("supply") },
  { type: "number", key: "leadDays", label: "Delivery lead time", default: D.leadDays, min: 1, max: 365, suffix: "days", showIf: is("supply") },
  {
    type: "segmented",
    key: "deliveryTerms",
    label: "Delivery",
    default: D.deliveryTerms,
    options: [
      { value: "supplier", label: "Supplier delivers" },
      { value: "buyer", label: "Buyer collects" },
    ],
    showIf: is("supply"),
  },
  { type: "number", key: "inspectionDays", label: "Inspection period", default: D.inspectionDays, min: 1, max: 90, suffix: "days", showIf: is("supply") },
  { type: "number", key: "warrantyMonths", label: "Product warranty", default: D.warrantyMonths, min: 1, max: 120, suffix: "months", showIf: is("reseller", "supply") },
  { type: "toggle", key: "exclusive", label: "Make the agreement exclusive", default: D.exclusive, width: "full", hint: "Exclusive arrangements can raise competition-law questions in some places.", showIf: is("collaboration", "referral", "reseller") },

  { type: "heading", key: "h-pay", label: "Payment terms", showIf: (v) => is("referral", "reseller", "supply")(v) || (is("collaboration")(v) && bool(v, "shareRevenue")) },
  { type: "number", key: "paymentDays", label: "Payments due within", default: D.paymentDays, min: 1, max: 180, suffix: "days", showIf: (v) => is("referral", "reseller", "supply")(v) || (is("collaboration")(v) && bool(v, "shareRevenue")) },
  { type: "number", key: "lateInterest", label: "Late payment interest", default: D.lateInterest, min: 0, max: 10, step: 0.5, suffix: "% / month", hint: "0 means no interest.", showIf: is("referral", "reseller", "supply") },

  { type: "heading", key: "h-protect", label: "Protections", showIf: not("mou") },
  { type: "toggle", key: "confidentiality", label: "Mutual confidentiality clause", default: D.confidentiality, width: "full", hint: "An MoU always includes confidentiality.", showIf: not("mou") },
  { type: "toggle", key: "dataProtection", label: "Data protection clause (parties share personal data)", default: D.dataProtection, width: "full", showIf: not("mou") },
  { type: "toggle", key: "compliance", label: "Anti-bribery, sanctions and compliance clause", default: D.compliance, width: "full", showIf: not("mou") },
  { type: "toggle", key: "nonSolicit", label: "Neither party hires the other's staff", default: D.nonSolicit, width: "full", showIf: not("mou") },
  { type: "number", key: "nonSolicitMonths", label: "Non-solicitation after the term", default: D.nonSolicitMonths, min: 1, max: 36, suffix: "months", showIf: (v) => not("mou")(v) && bool(v, "nonSolicit") },
  { type: "toggle", key: "indemnity", label: "Mutual indemnification for third-party claims", default: D.indemnity, width: "full", showIf: not("mou") },
  { type: "toggle", key: "liabilityCap", label: "Cap liability at 12 months of payments", default: D.liabilityCap, width: "full", showIf: not("mou", "collaboration") },
  { type: "number", key: "noticeDays", label: "Notice to end or not renew", default: D.noticeDays, min: 1, max: 365, suffix: "days", showIf: not("mou") },
  { type: "number", key: "cureDays", label: "Time to fix a breach", default: D.cureDays, min: 1, max: 90, suffix: "days", showIf: not("mou") },
  { type: "toggle", key: "witnesses", label: "Add witness lines", default: D.witnesses, width: "full" },

  ...lawFields(),
  ...signerFields([
    { prefix: "partyA", label: "First party" },
    { prefix: "partyB", label: "Second party" },
  ]),
];

function toInput(v: Values): BusinessAgreementInput {
  return {
    ...readLaw(v),
    type: typeOf(v),
    partyA: readParty(v, "partyA"),
    partyB: readParty(v, "partyB"),
    effectiveDate: str(v, "effectiveDate"),
    currency: str(v, "currency", D.currency),
    objectives: str(v, "objectives"),
    dutiesA: str(v, "dutiesA"),
    dutiesB: str(v, "dutiesB"),
    termMonths: num(v, "termMonths", D.termMonths),
    autoRenew: bool(v, "autoRenew"),
    renewalMonths: num(v, "renewalMonths", D.renewalMonths),
    meetings: oneOf(str(v, "meetings"), ["monthly", "quarterly", "as-needed"] as const, "quarterly"),
    shareRevenue: bool(v, "shareRevenue"),
    shareA: num(v, "shareA", D.shareA),
    commissionPct: num(v, "commissionPct", D.commissionPct),
    commissionMonths: num(v, "commissionMonths", D.commissionMonths),
    confirmDays: num(v, "confirmDays", D.confirmDays),
    products: str(v, "products").trim(),
    territory: str(v, "territory").trim(),
    exclusive: bool(v, "exclusive"),
    discountPct: num(v, "discountPct", D.discountPct),
    minAnnualPurchase: numOrNull(v, "minAnnualPurchase"),
    pricing: str(v, "pricing").trim(),
    leadDays: num(v, "leadDays", D.leadDays),
    minOrder: str(v, "minOrder").trim(),
    deliveryTerms: oneOf(str(v, "deliveryTerms"), ["supplier", "buyer"] as const, "supplier"),
    inspectionDays: num(v, "inspectionDays", D.inspectionDays),
    warrantyMonths: num(v, "warrantyMonths", D.warrantyMonths),
    paymentDays: num(v, "paymentDays", D.paymentDays),
    lateInterest: num(v, "lateInterest", D.lateInterest),
    definitiveDays: num(v, "definitiveDays", D.definitiveDays),
    confidentiality: bool(v, "confidentiality"),
    dataProtection: bool(v, "dataProtection"),
    compliance: bool(v, "compliance"),
    nonSolicit: bool(v, "nonSolicit"),
    nonSolicitMonths: num(v, "nonSolicitMonths", D.nonSolicitMonths),
    indemnity: bool(v, "indemnity"),
    liabilityCap: bool(v, "liabilityCap"),
    noticeDays: num(v, "noticeDays", D.noticeDays),
    cureDays: num(v, "cureDays", D.cureDays),
    witnesses: bool(v, "witnesses"),
  };
}

function generate(v: Values): GeneratedDoc {
  return { kind: "document", ...buildBusinessAgreement(toInput(v)) };
}

export default function BusinessAgreementGenerator() {
  return (
    <GeneratorTool
      fields={fields}
      generate={generate}
      storageKey="business-agreement-generator"
      filename={(v) => `${typeOf(v)}-agreement-${slugify(str(v, "partyA") || "party-a")}-${slugify(str(v, "partyB") || "party-b")}`}
      exports={["copy", "doc", "pdf", "txt", "print"]}
      disclaimer="This template is general information, not legal advice. Commercial, competition, tax and data protection law differs by country and state, and exclusive or territorial terms can raise legal questions. Have a qualified lawyer review the agreement before you sign it."
    />
  );
}
