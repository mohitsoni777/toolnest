"use client";

import { GeneratorTool, bool, num, numOrNull, str, type FieldDef, type GeneratedDoc, type Values } from "@/components/tool-kit";
import { slugify } from "@/lib/text";
import { currencyField, lawFields, readLaw } from "../../_shared/legal-p0-1/fields";
import { oneOf } from "../../_shared/legal-p0-1/types";
import { BUSINESS_TYPES, DEFAULT_TERMS_INPUT as D, buildTerms, impliedFeatures, type BusinessType, type FeatureKey, type TermsInput } from "./logic";

const TYPE_VALUES = BUSINESS_TYPES.map((t) => t.value) as readonly BusinessType[];
const typeOf = (v: Values): BusinessType => oneOf(str(v, "businessType"), TYPE_VALUES, "informational");
/** True when the business type always includes this feature, so the form hides its toggle. */
const implied = (v: Values, k: FeatureKey) => impliedFeatures(typeOf(v)).includes(k);
const notImplied = (k: FeatureKey) => (v: Values) => !implied(v, k);
const hasPayments = (v: Values) => implied(v, "payments") || bool(v, "payments");
const hasUserContent = (v: Values) => implied(v, "userContent") || bool(v, "userContent");

const fields: FieldDef[] = [
  { type: "heading", key: "h-business", label: "Your business" },
  { type: "text", key: "businessName", label: "Website or business name", optional: true, placeholder: "Acme Store" },
  { type: "text", key: "legalName", label: "Legal owner (if different)", optional: true, placeholder: "Acme Retail Pvt Ltd", hint: "The company or person that owns the website." },
  { type: "text", key: "website", label: "Website or app address", optional: true, placeholder: "https://www.example.com" },
  { type: "text", key: "contactEmail", label: "Contact email", optional: true, placeholder: "support@example.com" },
  { type: "text", key: "address", label: "Postal address (optional)", optional: true, width: "full", placeholder: "Street, city, state, country" },
  { type: "date", key: "effectiveDate", label: "Effective date", default: "today", optional: true },
  {
    type: "select",
    key: "businessType",
    label: "What kind of business is it?",
    default: D.businessType,
    width: "full",
    hint: "Adds the sections that fit, such as shipping for stores or seller rules for marketplaces.",
    options: BUSINESS_TYPES.map((t) => ({ value: t.value, label: t.label })),
  },

  { type: "heading", key: "h-features", label: "What does your service include?" },
  { type: "toggle", key: "accounts", label: "User accounts and logins", default: D.accounts, width: "full", showIf: notImplied("accounts") },
  { type: "toggle", key: "userContent", label: "User-generated content (reviews, comments, uploads)", default: D.userContent, width: "full", showIf: notImplied("userContent") },
  { type: "toggle", key: "payments", label: "Paid products or services", default: D.payments, width: "full", showIf: notImplied("payments") },
  { type: "toggle", key: "subscriptions", label: "Subscriptions that renew automatically", default: D.subscriptions, width: "full", showIf: hasPayments },
  { type: "toggle", key: "freeTrial", label: "Free trials", default: D.freeTrial, width: "full", showIf: hasPayments },
  { type: "toggle", key: "physicalGoods", label: "Shipping of physical goods", default: D.physicalGoods, width: "full", showIf: notImplied("physicalGoods") },
  { type: "toggle", key: "digitalProducts", label: "Digital downloads or courses", default: D.digitalProducts, width: "full", showIf: notImplied("digitalProducts") },
  { type: "toggle", key: "affiliate", label: "Affiliate links or sponsored content", default: D.affiliate, width: "full" },
  { type: "toggle", key: "thirdPartyLinks", label: "Links to other websites", default: D.thirdPartyLinks, width: "full" },
  {
    type: "select",
    key: "minAge",
    label: "Minimum age to use the service",
    default: String(D.minAge),
    options: [
      { value: "0", label: "No minimum age stated" },
      { value: "13", label: "13 or older" },
      { value: "16", label: "16 or older" },
      { value: "18", label: "18 or older" },
    ],
  },

  { type: "heading", key: "h-refunds", label: "Refunds", showIf: hasPayments },
  {
    type: "select",
    key: "refundMode",
    label: "Refund approach",
    default: D.refundMode,
    options: [
      { value: "separate", label: "Refer to a separate Refund Policy" },
      { value: "window", label: "Refunds within a set number of days" },
      { value: "none", label: "All sales final (except where the law requires)" },
    ],
    showIf: hasPayments,
  },
  { type: "number", key: "refundDays", label: "Refund window", default: D.refundDays, min: 1, max: 365, suffix: "days", showIf: (v) => hasPayments(v) && str(v, "refundMode") === "window" },

  { type: "heading", key: "h-liability", label: "Liability and legal terms" },
  currencyField(),
  {
    type: "select",
    key: "liabilityCap",
    label: "Limit on your liability",
    default: D.liabilityCap,
    options: [
      { value: "paid12", label: "Amount the user paid in the last 12 months" },
      { value: "fixed", label: "A fixed amount" },
      { value: "none", label: "No cap, only exclusion of indirect loss" },
    ],
  },
  {
    type: "number",
    key: "liabilityAmount",
    label: "Cap amount",
    default: D.liabilityAmount,
    min: 0,
    optional: true,
    hint: "The fixed cap, or a minimum cap when users have paid nothing.",
    showIf: (v) => str(v, "liabilityCap") !== "none",
  },
  { type: "toggle", key: "indemnity", label: "User indemnifies you for misuse", default: D.indemnity, width: "full", hint: "Consumer laws in some places limit this. The clause applies only where the law allows." },
  { type: "toggle", key: "dmca", label: "Add a copyright (DMCA) complaint procedure", default: D.dmca, width: "full", hint: "Mainly for US-facing sites that host user content." },
  { type: "text", key: "dmcaEmail", label: "Copyright agent email", optional: true, placeholder: "copyright@example.com", showIf: (v) => bool(v, "dmca") },
  { type: "number", key: "changeNoticeDays", label: "Notice of material changes", default: D.changeNoticeDays, min: 0, max: 180, suffix: "days" },
  {
    type: "text",
    key: "grievanceOfficer",
    label: "Grievance Officer name (India)",
    optional: true,
    hint: "Indian rules expect stores, marketplaces and platforms to name one.",
    showIf: (v) => str(v, "jurisdiction") === "india" && (hasPayments(v) || hasUserContent(v)),
  },
  ...lawFields(),
];

function toInput(v: Values): TermsInput {
  return {
    ...readLaw(v),
    businessName: str(v, "businessName").trim(),
    legalName: str(v, "legalName").trim(),
    website: str(v, "website").trim(),
    contactEmail: str(v, "contactEmail").trim(),
    address: str(v, "address").trim(),
    effectiveDate: str(v, "effectiveDate"),
    businessType: typeOf(v),
    accounts: bool(v, "accounts"),
    userContent: bool(v, "userContent"),
    payments: bool(v, "payments"),
    subscriptions: bool(v, "subscriptions"),
    freeTrial: bool(v, "freeTrial"),
    physicalGoods: bool(v, "physicalGoods"),
    digitalProducts: bool(v, "digitalProducts"),
    affiliate: bool(v, "affiliate"),
    thirdPartyLinks: bool(v, "thirdPartyLinks"),
    minAge: Number(oneOf(str(v, "minAge"), ["0", "13", "16", "18"] as const, "18")) as TermsInput["minAge"],
    refundMode: oneOf(str(v, "refundMode"), ["separate", "none", "window"] as const, "separate"),
    refundDays: num(v, "refundDays", D.refundDays),
    currency: str(v, "currency", D.currency),
    liabilityCap: oneOf(str(v, "liabilityCap"), ["paid12", "fixed", "none"] as const, "paid12"),
    liabilityAmount: numOrNull(v, "liabilityAmount"),
    indemnity: bool(v, "indemnity"),
    dmca: bool(v, "dmca"),
    dmcaEmail: str(v, "dmcaEmail").trim(),
    changeNoticeDays: num(v, "changeNoticeDays", D.changeNoticeDays),
    grievanceOfficer: str(v, "grievanceOfficer").trim(),
  };
}

function generate(v: Values): GeneratedDoc {
  return { kind: "document", ...buildTerms(toInput(v)) };
}

export default function TermsAndConditionsGenerator() {
  return (
    <GeneratorTool
      fields={fields}
      generate={generate}
      storageKey="terms-and-conditions-generator"
      filename={(v) => `terms-and-conditions-${slugify(str(v, "businessName") || "website")}`}
      exports={["copy", "doc", "pdf", "md", "html", "txt", "print"]}
      previewTitle="Terms preview"
      disclaimer="This template is general information, not legal advice. Website, consumer-protection and e-commerce laws differ by country and state, and your terms must match how your business actually works. Have a qualified lawyer review them before you publish."
    />
  );
}
