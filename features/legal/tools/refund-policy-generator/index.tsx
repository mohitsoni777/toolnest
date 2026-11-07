"use client";

import { GeneratorTool, bool, num, numOrNull, str, type FieldDef, type GeneratedDoc, type Values } from "@/components/tool-kit";
import { slugify } from "@/lib/text";
import { oneOf } from "../../_shared/legal-p0-1/types";
import {
  BUSINESS_LABELS,
  DEFAULT_REFUND_INPUT as D,
  EXCEPTIONS_BY_TYPE,
  EXCEPTION_LABELS,
  REASONS_BY_TYPE,
  REASON_LABELS,
  buildRefundPolicy,
  type ExceptionKey,
  type ReasonKey,
  type RefundBusiness,
  type RefundInput,
} from "./logic";

const TYPES = Object.keys(BUSINESS_LABELS) as RefundBusiness[];
const typeOf = (v: Values): RefundBusiness => oneOf(str(v, "businessType"), TYPES, "physical");
const isPhysical = (v: Values) => typeOf(v) === "physical";
const REASON_KEYS = Object.keys(REASON_LABELS) as ReasonKey[];
const EXCEPTION_KEYS = Object.keys(EXCEPTION_LABELS) as ExceptionKey[];
const notFinal = (v: Values) => str(v, "style") !== "no-refund";

const fields: FieldDef[] = [
  { type: "heading", key: "h-business", label: "Your business" },
  { type: "text", key: "businessName", label: "Store or business name", optional: true, placeholder: "Acme Store" },
  { type: "text", key: "legalName", label: "Legal owner (if different)", optional: true, placeholder: "Acme Retail Pvt Ltd" },
  { type: "text", key: "website", label: "Website address", optional: true, placeholder: "https://www.example.com" },
  { type: "text", key: "contactEmail", label: "Support email", optional: true, placeholder: "support@example.com" },
  { type: "text", key: "phone", label: "Support phone (optional)", optional: true },
  { type: "date", key: "effectiveDate", label: "Effective date", default: "today", optional: true },
  { type: "text", key: "address", label: "Postal address (optional)", optional: true, width: "full", placeholder: "Street, city, state, country" },
  {
    type: "select",
    key: "businessType",
    label: "What do you sell?",
    default: D.businessType,
    width: "full",
    options: TYPES.map((t) => ({ value: t, label: BUSINESS_LABELS[t] })),
  },
  {
    type: "select",
    key: "style",
    label: "Your refund approach",
    default: D.style,
    width: "full",
    options: [
      { value: "refund", label: "Refunds within a set number of days" },
      { value: "refund-or-replace", label: "Replacement or refund" },
      { value: "store-credit", label: "Store credit only" },
      { value: "no-refund", label: "All sales final, except when something is wrong" },
    ],
  },

  { type: "heading", key: "h-window", label: "Timeframes" },
  { type: "number", key: "windowDays", label: "Request window", default: D.windowDays, min: 1, max: 365, suffix: "days" },
  {
    type: "segmented",
    key: "windowStart",
    label: "Window counts from",
    default: D.windowStart,
    options: [
      { value: "delivery", label: "Delivery" },
      { value: "purchase", label: "Purchase" },
    ],
    showIf: isPhysical,
  },
  { type: "number", key: "reviewDays", label: "You reply within", default: D.reviewDays, min: 1, max: 30, suffix: "business days" },
  { type: "number", key: "refundDays", label: "Refund issued within", default: D.refundDays, min: 1, max: 60, suffix: "business days", hint: "After you approve the request or receive the return." },

  { type: "heading", key: "h-reasons", label: "When can customers get a refund?", hint: "Switch on the reasons you accept." },
  ...REASON_KEYS.map<FieldDef>((k) => ({
    type: "toggle",
    key: `reason_${k}`,
    label: REASON_LABELS[k],
    default: D.reasons.includes(k),
    width: "full",
    showIf: (v) => REASONS_BY_TYPE[typeOf(v)].includes(k) && (k !== "changeOfMind" || notFinal(v)),
  })),
  { type: "toggle", key: "proofOfPurchase", label: "Customer must give an order number or proof of purchase", default: D.proofOfPurchase, width: "full" },
  { type: "toggle", key: "unused", label: "Item must be unused and in the condition received", default: D.unused, width: "full", showIf: (v) => isPhysical(v) && notFinal(v) },
  { type: "toggle", key: "originalPackaging", label: "Item must be in its original packaging", default: D.originalPackaging, width: "full", showIf: (v) => isPhysical(v) && notFinal(v) },

  { type: "heading", key: "h-exceptions", label: "What cannot be refunded?" },
  ...EXCEPTION_KEYS.map<FieldDef>((k) => ({
    type: "toggle",
    key: `exception_${k}`,
    label: EXCEPTION_LABELS[k],
    default: D.exceptions.includes(k),
    width: "full",
    showIf: (v) => EXCEPTIONS_BY_TYPE[typeOf(v)].includes(k),
  })),
  { type: "textarea", key: "customExceptions", label: "Other non-refundable items (optional)", rows: 3, optional: true, width: "full", hint: "One per line.", placeholder: "Mattresses\nOpened candles" },

  { type: "heading", key: "h-returns", label: "Returns and exchanges", showIf: (v) => isPhysical(v) && notFinal(v) },
  {
    type: "select",
    key: "returnShipping",
    label: "Who pays return shipping?",
    default: D.returnShipping,
    options: [
      { value: "customer", label: "Customer (unless our mistake)" },
      { value: "business-if-fault", label: "We pay if it is our mistake" },
      { value: "business", label: "We always pay" },
    ],
    showIf: (v) => isPhysical(v) && notFinal(v),
  },
  { type: "toggle", key: "restockingFee", label: "Deduct a restocking fee", default: D.restockingFee, width: "full", showIf: (v) => isPhysical(v) && notFinal(v) },
  { type: "number", key: "restockingPct", label: "Restocking fee", default: D.restockingPct, min: 0, max: 100, step: 1, suffix: "% of price", showIf: (v) => isPhysical(v) && notFinal(v) && bool(v, "restockingFee") },
  { type: "toggle", key: "exchanges", label: "Offer exchanges and replacements", default: D.exchanges, width: "full" },

  { type: "heading", key: "h-subs", label: "Subscriptions, trials and bookings" },
  { type: "toggle", key: "subscription", label: "You sell subscriptions", default: D.subscription, width: "full" },
  {
    type: "select",
    key: "subscriptionMode",
    label: "Refunds on subscriptions",
    default: D.subscriptionMode,
    width: "full",
    options: [
      { value: "no-partial", label: "No refund for a billing period already started" },
      { value: "prorata", label: "Refund the unused part of the period" },
      { value: "renewal-window", label: "Refund an unwanted renewal if asked soon after" },
    ],
    showIf: (v) => bool(v, "subscription"),
  },
  { type: "number", key: "renewalWindowDays", label: "Renewal refund window", default: D.renewalWindowDays, min: 1, max: 60, suffix: "days", showIf: (v) => bool(v, "subscription") && str(v, "subscriptionMode") === "renewal-window" },
  { type: "toggle", key: "freeTrial", label: "You offer free trials", default: D.freeTrial, width: "full" },
  { type: "number", key: "cancelHours", label: "Free cancellation up to", default: D.cancelHours, min: 0, max: 720, optional: true, suffix: "hours before", hint: "Empty or 0 leaves the booking section out.", showIf: (v) => typeOf(v) === "service" },

  { type: "heading", key: "h-legal", label: "Legal extras" },
  { type: "toggle", key: "chargebacks", label: "Ask customers to contact you before a chargeback", default: D.chargebacks, width: "full" },
  { type: "toggle", key: "consumerRights", label: "Mention statutory consumer rights (EU and UK 14-day cancellation)", default: D.consumerRights, width: "full" },
  { type: "toggle", key: "indiaRules", label: "Add an India Grievance Officer (E-Commerce Rules, 2020)", default: D.indiaRules, width: "full" },
  { type: "text", key: "grievanceOfficer", label: "Grievance Officer name", optional: true, placeholder: "Neha Kulkarni", showIf: (v) => bool(v, "indiaRules") },
];

function toInput(v: Values): RefundInput {
  return {
    businessName: str(v, "businessName").trim(),
    legalName: str(v, "legalName").trim(),
    website: str(v, "website").trim(),
    contactEmail: str(v, "contactEmail").trim(),
    phone: str(v, "phone").trim(),
    address: str(v, "address").trim(),
    effectiveDate: str(v, "effectiveDate"),
    businessType: typeOf(v),
    style: oneOf(str(v, "style"), ["refund", "refund-or-replace", "store-credit", "no-refund"] as const, "refund"),
    windowDays: num(v, "windowDays", D.windowDays),
    windowStart: oneOf(str(v, "windowStart"), ["delivery", "purchase"] as const, "delivery"),
    reasons: REASON_KEYS.filter((k) => bool(v, `reason_${k}`)),
    unused: bool(v, "unused"),
    originalPackaging: bool(v, "originalPackaging"),
    proofOfPurchase: bool(v, "proofOfPurchase"),
    exceptions: EXCEPTION_KEYS.filter((k) => bool(v, `exception_${k}`)),
    customExceptions: str(v, "customExceptions"),
    returnShipping: oneOf(str(v, "returnShipping"), ["customer", "business", "business-if-fault"] as const, "customer"),
    restockingFee: bool(v, "restockingFee"),
    restockingPct: num(v, "restockingPct", D.restockingPct),
    reviewDays: num(v, "reviewDays", D.reviewDays),
    refundDays: num(v, "refundDays", D.refundDays),
    exchanges: bool(v, "exchanges"),
    subscription: bool(v, "subscription"),
    subscriptionMode: oneOf(str(v, "subscriptionMode"), ["no-partial", "prorata", "renewal-window"] as const, "no-partial"),
    renewalWindowDays: num(v, "renewalWindowDays", D.renewalWindowDays),
    freeTrial: bool(v, "freeTrial"),
    cancelHours: numOrNull(v, "cancelHours"),
    chargebacks: bool(v, "chargebacks"),
    consumerRights: bool(v, "consumerRights"),
    grievanceOfficer: str(v, "grievanceOfficer").trim(),
    indiaRules: bool(v, "indiaRules"),
  };
}

function generate(v: Values): GeneratedDoc {
  return { kind: "document", ...buildRefundPolicy(toInput(v)) };
}

export default function RefundPolicyGenerator() {
  return (
    <GeneratorTool
      fields={fields}
      generate={generate}
      storageKey="refund-policy-generator"
      filename={(v) => `refund-policy-${slugify(str(v, "businessName") || "store")}`}
      exports={["copy", "doc", "pdf", "md", "html", "txt", "print"]}
      previewTitle="Refund policy preview"
      disclaimer="This template is general information, not legal advice. Consumer-protection, e-commerce and cancellation laws differ by country and state, and some rights cannot be removed by a policy. Have a qualified lawyer review it before you publish."
    />
  );
}
