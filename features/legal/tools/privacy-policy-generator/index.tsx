"use client";

import { GeneratorTool, bool, str, type FieldDef, type GeneratedDoc, type Values } from "@/components/tool-kit";
import { slugify } from "@/lib/text";
import { oneOf } from "../../_shared/legal-p0-1/types";
import { DEFAULT_PRIVACY_INPUT as D, PRIVACY_BUSINESS_TYPES, buildPrivacyPolicy, impliedData, type ChildrenPolicy, type DataKey, type PrivacyBusinessType, type PrivacyInput } from "./logic";

const TYPE_VALUES = PRIVACY_BUSINESS_TYPES.map((t) => t.value) as readonly PrivacyBusinessType[];
const typeOf = (v: Values): PrivacyBusinessType => oneOf(str(v, "businessType"), TYPE_VALUES, "informational");
const isImplied = (v: Values, k: DataKey) => impliedData(typeOf(v)).includes(k);
const notImplied = (k: DataKey) => (v: Values) => !isImplied(v, k);
const collects = (v: Values, k: DataKey) => isImplied(v, k) || bool(v, `data_${k}`);

/** Data toggles the form asks about. "device" is always collected, so it has no toggle. */
const DATA_FIELDS: { key: DataKey; label: string }[] = [
  { key: "contact", label: "Contact details (name, email, phone, address)" },
  { key: "account", label: "Accounts with usernames and passwords" },
  { key: "payment", label: "Payment and billing details" },
  { key: "location", label: "Location data" },
  { key: "usage", label: "Usage data (pages viewed, features used)" },
  { key: "userContent", label: "User content (comments, reviews, uploads)" },
  { key: "support", label: "Support requests and survey responses" },
  { key: "marketing", label: "Email newsletters and marketing" },
  { key: "social", label: "Sign-in with a social media account" },
];

const fields: FieldDef[] = [
  { type: "heading", key: "h-business", label: "Your business" },
  { type: "text", key: "businessName", label: "Website or business name", optional: true, placeholder: "Acme Store" },
  { type: "text", key: "legalName", label: "Legal owner (if different)", optional: true, placeholder: "Acme Retail Pvt Ltd", hint: "The company or person responsible for the data." },
  { type: "text", key: "website", label: "Website or app address", optional: true, placeholder: "https://www.example.com" },
  { type: "text", key: "contactEmail", label: "Privacy contact email", optional: true, placeholder: "privacy@example.com" },
  { type: "text", key: "address", label: "Postal address (optional)", optional: true, width: "full", placeholder: "Street, city, state, country" },
  { type: "date", key: "effectiveDate", label: "Effective date", default: "today", optional: true },
  {
    type: "select",
    key: "businessType",
    label: "What kind of business is it?",
    default: D.businessType,
    width: "full",
    hint: "Data that this kind of business always collects is included automatically.",
    options: PRIVACY_BUSINESS_TYPES.map((t) => ({ value: t.value, label: t.label })),
  },

  { type: "heading", key: "h-data", label: "What personal data do you collect?", hint: "Device and log data such as IP address is always included." },
  ...DATA_FIELDS.map<FieldDef>((f) => ({ type: "toggle", key: `data_${f.key}`, label: f.label, default: false, width: "full", showIf: notImplied(f.key) })),

  { type: "heading", key: "h-tech", label: "Cookies, analytics and advertising" },
  { type: "toggle", key: "cookies", label: "Cookies and similar technologies", default: D.cookies, width: "full" },
  { type: "toggle", key: "analytics", label: "Website or app analytics", default: D.analytics, width: "full" },
  { type: "text", key: "analyticsProvider", label: "Analytics provider", optional: true, placeholder: "Google Analytics", showIf: (v) => bool(v, "analytics") },
  { type: "toggle", key: "advertising", label: "Third-party advertising or retargeting", default: D.advertising, width: "full", hint: "Counts as sharing or a sale under some privacy laws." },
  { type: "text", key: "paymentProviders", label: "Payment providers", optional: true, placeholder: "Stripe, Razorpay, PayPal", showIf: (v) => collects(v, "payment") },

  { type: "heading", key: "h-handling", label: "Children, storage and security" },
  {
    type: "select",
    key: "children",
    label: "Who is the service for?",
    default: D.children,
    width: "full",
    options: [
      { value: "under18", label: "Adults only: not directed to anyone under 18" },
      { value: "under16", label: "Not directed to anyone under 16" },
      { value: "under13", label: "Not directed to anyone under 13" },
      { value: "directed", label: "Includes features for children (with parental consent)" },
    ],
  },
  { type: "toggle", key: "international", label: "Data is stored or processed in other countries", default: D.international, width: "full" },
  { type: "textarea", key: "retention", label: "How long you keep data (optional)", rows: 3, optional: true, width: "full", placeholder: "Account data is kept while the account is active and for 3 years after. Order records are kept for 8 years for tax purposes.", hint: "Empty uses a general statement." },
  { type: "toggle", key: "secTls", label: "Encryption in transit (HTTPS)", default: D.secTls, width: "full", hint: "Only switch on the safeguards you really use." },
  { type: "toggle", key: "secEncrypt", label: "Encryption of stored data", default: D.secEncrypt, width: "full" },
  { type: "toggle", key: "secAccess", label: "Access limited to staff who need it", default: D.secAccess, width: "full" },
  { type: "toggle", key: "secBackups", label: "Regular backups and monitoring", default: D.secBackups, width: "full" },

  { type: "heading", key: "h-laws", label: "Privacy laws that apply to your users" },
  { type: "toggle", key: "gdpr", label: "GDPR and UK GDPR (users in Europe and the UK)", default: D.gdpr, width: "full" },
  { type: "text", key: "dpoEmail", label: "Data protection officer or EU/UK representative email", optional: true, placeholder: "dpo@example.com", showIf: (v) => bool(v, "gdpr") },
  { type: "toggle", key: "ccpa", label: "CCPA and CPRA (California residents)", default: D.ccpa, width: "full" },
  { type: "toggle", key: "dpdp", label: "India: Digital Personal Data Protection Act", default: D.dpdp, width: "full" },
  { type: "text", key: "grievanceOfficer", label: "Grievance Officer name", optional: true, placeholder: "Neha Kulkarni", showIf: (v) => bool(v, "dpdp") },
];

function toInput(v: Values): PrivacyInput {
  const data = DATA_FIELDS.map((f) => f.key).filter((k) => bool(v, `data_${k}`));
  return {
    businessName: str(v, "businessName").trim(),
    legalName: str(v, "legalName").trim(),
    website: str(v, "website").trim(),
    contactEmail: str(v, "contactEmail").trim(),
    address: str(v, "address").trim(),
    effectiveDate: str(v, "effectiveDate"),
    businessType: typeOf(v),
    data,
    cookies: bool(v, "cookies"),
    analytics: bool(v, "analytics"),
    analyticsProvider: str(v, "analyticsProvider").trim(),
    advertising: bool(v, "advertising"),
    paymentProviders: str(v, "paymentProviders").trim(),
    international: bool(v, "international"),
    children: oneOf<ChildrenPolicy>(str(v, "children"), ["under18", "under16", "under13", "directed"], "under18"),
    retention: str(v, "retention").trim(),
    secTls: bool(v, "secTls"),
    secEncrypt: bool(v, "secEncrypt"),
    secAccess: bool(v, "secAccess"),
    secBackups: bool(v, "secBackups"),
    gdpr: bool(v, "gdpr"),
    ccpa: bool(v, "ccpa"),
    dpdp: bool(v, "dpdp"),
    dpoEmail: str(v, "dpoEmail").trim(),
    grievanceOfficer: str(v, "grievanceOfficer").trim(),
  };
}

function generate(v: Values): GeneratedDoc {
  return { kind: "document", ...buildPrivacyPolicy(toInput(v)) };
}

export default function PrivacyPolicyGenerator() {
  return (
    <GeneratorTool
      fields={fields}
      generate={generate}
      storageKey="privacy-policy-generator"
      filename={(v) => `privacy-policy-${slugify(str(v, "businessName") || "website")}`}
      exports={["copy", "doc", "pdf", "md", "html", "txt", "print"]}
      previewTitle="Privacy policy preview"
      disclaimer="This template is general information, not legal advice. A privacy policy must describe what you actually do with personal data, so edit it to match your practices. Privacy laws change and differ by country and state, so have a qualified lawyer review the policy before you publish it."
    />
  );
}
